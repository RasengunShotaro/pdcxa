import { createHash } from "node:crypto";
import { asc } from "drizzle-orm";
import { Effect, Layer, Result } from "effect";
import { TestClock } from "effect/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { invitations, mailRequests, users } from "#/db/schema";
import { AuthContext } from "#/domain/auth/principal";
import {
  MailQuotaExceededError,
  MailSendError,
  TooManyMailRequestsError,
} from "#/domain/errors";
import { SignupPage } from "#/domain/invitation/signup-page";
import { MailLedger } from "#/domain/mail/ledger";
import { MailSender, type メール } from "#/domain/mail/sender";
import { 登録画面を用意する } from "#/infrastructure/invitation/signup-page";
import { DbClient } from "#/infrastructure/postgres/client";
import { InvitationRepositoryLive } from "#/infrastructure/postgres/invitation-repo";
import { メール台帳を作る } from "#/infrastructure/postgres/mail-ledger";
import type { DbClient as DrizzleDb } from "#/lib/db";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
} from "#/utils/test/setup-db";
import { 招待を作成する } from "./create-invitation";

const 時刻 = (time: string) => new Date(`2027-01-10T${time}Z`);

describe("招待を作成する", () => {
  const ctx: { db?: DrizzleDb } = {};

  const テストDB = () => {
    if (!ctx.db) {
      throw new Error("テストDBが起動していない");
    }
    return ctx.db;
  };

  const 招待を用意する = ({
    送信の結果 = Effect.void,
    appUrl = "https://app.example.com",
  }: {
    送信の結果?: Effect.Effect<void, MailSendError>;
    appUrl?: string;
  } = {}) => {
    const 届いたメール: メール[] = [];
    const layer = Layer.mergeAll(
      Layer.succeed(MailSender, {
        送る: (mail) =>
          送信の結果.pipe(
            Effect.tap(() => {
              届いたメール.push(mail);
              return Effect.void;
            }),
          ),
      }),
      Layer.succeed(
        MailLedger,
        メール台帳を作る({ db: テストDB(), secret: "test-secret" }),
      ),
      Layer.succeed(SignupPage, 登録画面を用意する(appUrl)),
      InvitationRepositoryLive.pipe(
        Layer.provide(Layer.succeed(DbClient, テストDB())),
      ),
      Layer.succeed(AuthContext, { userId: "taro" }),
    );
    const 招待する = ({
      emailAddress = "hanako@example.com",
      now = 時刻("10:00:00"),
    }: {
      emailAddress?: string;
      now?: Date;
    } = {}) =>
      Effect.runPromise(
        Effect.gen(function* () {
          yield* TestClock.setTime(now.getTime());
          return yield* Effect.result(
            招待を作成する({ emailAddress, source: "203.0.113.1" }),
          );
        }).pipe(Effect.provide([layer, TestClock.layer()])),
      );
    return { 届いたメール, 招待する };
  };

  const 今日の送信を記録する = (数: number) =>
    テストDB()
      .insert(mailRequests)
      .values(
        Array.from({ length: 数 }, (_, index) => ({
          addressHash: `address-${index}`,
          sourceHash: "source",
          kind: "sign-in",
          createdAt: 時刻("01:00:00"),
          sentAt: 時刻("01:00:00"),
        })),
      );

  const 利用者を登録する = (email: string) =>
    テストDB().insert(users).values({ id: email, email, name: "登録済みの人" });

  const 保存された招待 = () =>
    テストDB().select().from(invitations).orderBy(asc(invitations.createdAt));

  const 届いたトークン = (mail: メール | undefined): string => {
    if (mail?.kind !== "invitation") {
      throw new Error("招待のメールが届いていない");
    }
    return new URL(mail.url).searchParams.get("token") ?? "";
  };

  beforeAll(async () => {
    ctx.db = await テストDBを起動する();
  });

  beforeEach(async () => {
    await テストDBをリセットする(テストDB());
  });

  afterAll(async () => {
    await テストDBを削除する();
  });

  it("アドレスをそろえ、招待した人と 30 日後の期限を付けて保存する", async () => {
    const { 招待する } = 招待を用意する();

    await 招待する({
      emailAddress: "Hanako@Example.com ",
      now: 時刻("10:00:00"),
    });

    expect(await 保存された招待()).toMatchObject([
      {
        email: "hanako@example.com",
        invitedBy: "taro",
        createdAt: new Date("2027-01-10T10:00:00Z"),
        expiresAt: new Date("2027-02-09T10:00:00Z"),
        acceptedAt: null,
        revokedAt: null,
      },
    ]);
  });

  it("そろえたアドレスに、登録画面のリンクを送る", async () => {
    const { 届いたメール, 招待する } = 招待を用意する({
      appUrl: "https://app.example.com",
    });

    await 招待する({ emailAddress: "Hanako@Example.com " });

    expect(届いたメール).toEqual([
      {
        kind: "invitation",
        to: "hanako@example.com",
        url: expect.stringMatching(
          /^https:\/\/app\.example\.com\/signup\?token=[A-Za-z0-9_-]{43}$/,
        ),
      },
    ]);
  });

  it("送ったトークンは、ハッシュだけを保存する", async () => {
    const { 届いたメール, 招待する } = 招待を用意する();

    await 招待する();

    const token = 届いたトークン(届いたメール[0]);
    const saved = await 保存された招待();
    expect(saved.map(({ tokenHash }) => tokenHash)).toEqual([
      createHash("sha256").update(token).digest("hex"),
    ]);
    expect(JSON.stringify(saved)).not.toContain(token);
  });

  it("招待のメールを、送信済みとして数える", async () => {
    const { 招待する } = 招待を用意する();

    await 招待する({ now: 時刻("10:00:00") });

    expect(await テストDB().select().from(mailRequests)).toMatchObject([
      { kind: "invitation", sentAt: 時刻("10:00:00") },
    ]);
  });

  it("登録済みのアドレスには送らず、招待も残さずに、成功を返す", async () => {
    await 利用者を登録する("hanako@example.com");
    const { 届いたメール, 招待する } = 招待を用意する();

    const result = await 招待する({ emailAddress: "Hanako@example.com" });

    expect(result).toEqual(Result.succeed(undefined));
    expect(届いたメール).toEqual([]);
    expect(await 保存された招待()).toEqual([]);
  });

  it("同じアドレスをもう一度招待すると、前の招待を無効にし、違うトークンを送る", async () => {
    const { 届いたメール, 招待する } = 招待を用意する();

    await 招待する({ now: 時刻("10:00:00") });
    await 招待する({ now: 時刻("11:00:00") });

    expect((await 保存された招待()).map(({ revokedAt }) => revokedAt)).toEqual([
      時刻("11:00:00"),
      null,
    ]);
    expect(new Set(届いたメール.map(届いたトークン)).size).toBe(2);
  });

  it("今日 79 通なら招待を送る", async () => {
    await 今日の送信を記録する(79);
    const { 届いたメール, 招待する } = 招待を用意する();

    await 招待する();

    expect(届いたメール).toHaveLength(1);
  });

  it.each(["hanako@example.com", "registered@example.com"])(
    "今日 80 通なら、登録の有無によらず、%s への招待を残さずに断る",
    async (emailAddress) => {
      await 利用者を登録する("registered@example.com");
      await 今日の送信を記録する(80);
      const { 届いたメール, 招待する } = 招待を用意する();

      const result = await 招待する({ emailAddress });

      expect(result).toEqual(Result.fail(new MailQuotaExceededError()));
      expect(届いたメール).toEqual([]);
      expect(await 保存された招待()).toEqual([]);
    },
  );

  it.each(["hanako@example.com", "registered@example.com"])(
    "1 時間に 6 回目なら、登録の有無によらず、%s への招待を断る",
    async (emailAddress) => {
      await 利用者を登録する("registered@example.com");
      const { 招待する } = 招待を用意する();
      for (const _ of [1, 2, 3, 4, 5]) {
        await 招待する({ emailAddress });
      }

      const result = await 招待する({ emailAddress });

      expect(result).toEqual(
        Result.fail(new TooManyMailRequestsError({ kind: "invitation" })),
      );
    },
  );

  it("送信に失敗したら、その失敗を返す", async () => {
    const 失敗 = new MailSendError({ message: "送れない" });
    const { 招待する } = 招待を用意する({ 送信の結果: Effect.fail(失敗) });

    expect(await 招待する()).toEqual(Result.fail(失敗));
  });

  it("画面の URL が設定されていなければ、招待を残さずに失敗を返す", async () => {
    const { 招待する } = 招待を用意する({ appUrl: "" });

    const result = await 招待する();

    expect(result).toEqual(
      Result.fail(
        new MailSendError({ message: "APP_URL が正しく設定されていない" }),
      ),
    );
    expect(await 保存された招待()).toEqual([]);
  });
});
