import { Effect, Layer, Logger, Result } from "effect";
import { TestClock } from "effect/testing";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { mailRequests, users } from "#/db/schema";
import { MailSendError } from "#/domain/errors";
import { MailLedger } from "#/domain/mail/ledger";
import {
  MailSender,
  type メール,
  type メールの種類,
} from "#/domain/mail/sender";
import { SupportNotifyAddress } from "#/domain/support/notify-address";
import type { SupportRegistrantDirectory } from "#/domain/support/registrant";
import { DbClient } from "#/infrastructure/postgres/client";
import { メール台帳を作る } from "#/infrastructure/postgres/mail-ledger";
import { SupportRegistrantDirectoryLive } from "#/infrastructure/postgres/support-registrant";
import { 通知先を用意する } from "#/infrastructure/support/notify-address";
import type { DbClient as DrizzleDb } from "#/lib/db";
import { メールの要求を受け付ける } from "#/services/mail/accept-mail-request";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
} from "#/utils/test/setup-db";
import { お問い合わせを運営に知らせる } from "./send-support-request";

const 時刻 = (time: string) => new Date(`2027-01-10T${time}Z`);

type お問い合わせ = Parameters<typeof お問い合わせを運営に知らせる>[0];

const anInquiry = (overrides: Partial<お問い合わせ> = {}): お問い合わせ => ({
  address: "taro@example.com",
  source: "203.0.113.1",
  お問い合わせ内容: "機種変更をして、メールが見られません。",
  ...overrides,
});

describe("お問い合わせを運営に知らせる", () => {
  const ctx: { db?: DrizzleDb } = {};

  const テストDB = () => {
    if (!ctx.db) {
      throw new Error("テストDBが起動していない");
    }
    return ctx.db;
  };

  const 窓口を用意する = ({
    送信の結果 = Effect.void,
    通知先 = "staff@example.com",
  }: {
    送信の結果?: Effect.Effect<void, MailSendError>;
    通知先?: string | undefined;
  } = {}) => {
    const 届いたメール: メール[] = [];
    const ログ: string[] = [];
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
      Layer.succeed(SupportNotifyAddress, 通知先を用意する(通知先)),
      SupportRegistrantDirectoryLive.pipe(
        Layer.provide(Layer.succeed(DbClient, テストDB())),
      ),
      Logger.layer([
        Logger.make(({ message }) => {
          ログ.push(String(message));
        }),
      ]),
    );
    const 実行する = <A, E>({
      effect,
      now = 時刻("10:00:00"),
    }: {
      effect: Effect.Effect<
        A,
        E,
        | MailSender
        | MailLedger
        | SupportNotifyAddress
        | SupportRegistrantDirectory
      >;
      now?: Date;
    }) =>
      Effect.runPromise(
        Effect.gen(function* () {
          yield* TestClock.setTime(now.getTime());
          return yield* Effect.result(effect);
        }).pipe(Effect.provide([layer, TestClock.layer()])),
      );
    const 問い合わせる = ({
      now,
      ...overrides
    }: Partial<お問い合わせ> & { now?: Date } = {}) =>
      実行する({
        effect: お問い合わせを運営に知らせる(anInquiry(overrides)),
        now,
      });
    return { 届いたメール, ログ, 実行する, 問い合わせる };
  };

  const 利用者を登録する = ({
    email = "taro@example.com",
    name = "太郎 田中",
  }: {
    email?: string;
    name?: string;
  } = {}) => テストDB().insert(users).values({ id: email, email, name });

  const 今日の送信を記録する = ({
    kind,
    数,
  }: {
    kind: メールの種類;
    数: number;
  }) =>
    テストDB()
      .insert(mailRequests)
      .values(
        Array.from({ length: 数 }, (_, index) => ({
          addressHash: `address-${index}`,
          sourceHash: "source",
          kind,
          createdAt: 時刻("01:00:00"),
          sentAt: 時刻("01:00:00"),
        })),
      );

  const 保存された要求 = () => テストDB().select().from(mailRequests);

  beforeAll(async () => {
    ctx.db = await テストDBを起動する();
  });

  beforeEach(async () => {
    await テストDBをリセットする(テストDB());
  });

  afterAll(async () => {
    await テストDBを削除する();
  });

  it("登録済みなら、大文字と空白の違いを無視して、運営に 1 通知らせる", async () => {
    await 利用者を登録する({ email: "taro@example.com", name: "太郎 田中" });
    const { 届いたメール, 問い合わせる } = 窓口を用意する({
      通知先: "staff@example.com",
    });

    await 問い合わせる({
      address: " Taro@Example.COM ",
      お問い合わせ内容: "メールが見られません。",
    });

    expect(届いたメール).toEqual([
      {
        kind: "support-request",
        to: "staff@example.com",
        名前: "太郎 田中",
        登録アドレス: "taro@example.com",
        お問い合わせ内容: "メールが見られません。",
      },
    ]);
  });

  it("運営に知らせたら、窓口から送ったものとして数える", async () => {
    await 利用者を登録する();
    const { 問い合わせる } = 窓口を用意する();

    await 問い合わせる({ now: 時刻("10:00:00") });

    expect(await 保存された要求()).toMatchObject([
      {
        kind: "support-request",
        createdAt: 時刻("10:00:00"),
        sentAt: 時刻("10:00:00"),
      },
    ]);
  });

  it("未登録なら、運営に知らせずに、要求だけを記録する", async () => {
    const { 届いたメール, 問い合わせる } = 窓口を用意する();

    await 問い合わせる({ address: "nobody@example.com" });

    expect(届いたメール).toEqual([]);
    expect(await 保存された要求()).toMatchObject([
      { kind: "support-request", sentAt: null },
    ]);
  });

  it("送れなければ、未送信のまま失敗を返す", async () => {
    await 利用者を登録する();
    const 失敗 = new MailSendError({ message: "送れない" });
    const { 問い合わせる } = 窓口を用意する({ 送信の結果: Effect.fail(失敗) });

    const result = await 問い合わせる();

    expect(result).toEqual(Result.fail(失敗));
    expect(await 保存された要求()).toMatchObject([{ sentAt: null }]);
  });

  it("通知先が設定されていなければ、送らずに失敗を返す", async () => {
    await 利用者を登録する();
    const { 届いたメール, 問い合わせる } = 窓口を用意する({ 通知先: " " });

    const result = await 問い合わせる();

    expect(result).toEqual(
      Result.fail(
        new MailSendError({
          message: "SUPPORT_NOTIFY_ADDRESS が設定されていない",
        }),
      ),
    );
    expect(届いたメール).toEqual([]);
  });

  it("同じアドレスからの 4 回目は、接続元が違っても、その日は知らせない", async () => {
    await 利用者を登録する();
    const { 届いたメール, 問い合わせる } = 窓口を用意する();

    for (const source of ["192.0.2.1", "192.0.2.2", "192.0.2.3", "192.0.2.4"]) {
      await 問い合わせる({ source });
    }

    expect(届いたメール).toHaveLength(3);
  });

  it("同じアドレスから同時に 10 件届いても、3 通だけ知らせる", async () => {
    await 利用者を登録する();
    const { 届いたメール, 問い合わせる } = 窓口を用意する();

    await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        問い合わせる({ source: `192.0.2.${index}` }),
      ),
    );

    expect(届いたメール).toHaveLength(3);
    expect(
      (await 保存された要求()).filter(({ sentAt }) => sentAt !== null),
    ).toHaveLength(3);
  });

  it("未登録のアドレスから 20 件届いた後も、登録済みの人の分は知らせる", async () => {
    await 利用者を登録する({ email: "taro@example.com" });
    const { 届いたメール, 問い合わせる } = 窓口を用意する();
    for (const [index] of Array.from({ length: 20 }).entries()) {
      await 問い合わせる({ address: `nobody${index}@example.com` });
    }

    await 問い合わせる({ address: "taro@example.com" });

    expect(届いたメール).toMatchObject([{ 登録アドレス: "taro@example.com" }]);
  });

  it("知らせた後の記録に失敗したら、処理の失敗とは分けて、アドレスを出さずにログに残す", async () => {
    await 利用者を登録する({ email: "taro@example.com" });
    const { 届いたメール, ログ, 問い合わせる } = 窓口を用意する();
    vi.spyOn(テストDB(), "update").mockImplementation(() => {
      throw new Error("Failed query: update taro@example.com");
    });

    const result = await 問い合わせる();
    vi.restoreAllMocks();

    expect(result).toEqual(Result.succeed(undefined));
    expect(届いたメール).toHaveLength(1);
    expect(ログ).toEqual([
      "送ったメールを台帳に記録できない: support-request Failed query: update [伏せた値]",
    ]);
  });

  it("上限に達した翌日（UTC）は、また知らせる", async () => {
    await 利用者を登録する();
    const { 届いたメール, 問い合わせる } = 窓口を用意する();
    for (const source of ["192.0.2.1", "192.0.2.2", "192.0.2.3"]) {
      await 問い合わせる({ source, now: 時刻("23:59:59") });
    }

    await 問い合わせる({ now: new Date("2027-01-11T00:00:00Z") });

    expect(届いたメール).toHaveLength(4);
  });

  it.each([
    { kind: "support-request", 数: 20 },
    { kind: "sign-in", 数: 80 },
  ] as const)(
    "今日 $kind を $数 通送っていたら、知らせずに、記録もしない",
    async ({ kind, 数 }) => {
      await 利用者を登録する();
      await 今日の送信を記録する({ kind, 数 });
      const { 届いたメール, 問い合わせる } = 窓口を用意する();

      await 問い合わせる();

      expect(届いたメール).toEqual([]);
      expect(await 保存された要求()).toHaveLength(数);
    },
  );

  it("上限で止めたことを、アドレスと内容を出さずにログに残す", async () => {
    await 利用者を登録する();
    await 今日の送信を記録する({ kind: "support-request", 数: 20 });
    const { ログ, 問い合わせる } = 窓口を用意する();

    await 問い合わせる({
      address: "taro@example.com",
      お問い合わせ内容: "秘密の相談",
    });

    expect(ログ).toEqual([expect.stringContaining("上限")]);
    expect(ログ.join()).not.toMatch(/taro|秘密の相談/);
  });

  it("窓口を 4 回使った後も、ログインのコードは要求できる", async () => {
    await 利用者を登録する();
    const { 実行する, 問い合わせる } = 窓口を用意する();
    for (const now of ["10:00:00", "10:00:01", "10:00:02", "10:00:03"]) {
      await 問い合わせる({ now: 時刻(now) });
    }

    const result = await 実行する({
      effect: メールの要求を受け付ける({
        address: "taro@example.com",
        source: "203.0.113.1",
        kind: "sign-in",
      }),
    });

    expect(result).toEqual(Result.succeed(undefined));
  });

  it("ログインのコードを何度も要求した後も、窓口は使える", async () => {
    await 利用者を登録する();
    const { 届いたメール, 実行する, 問い合わせる } = 窓口を用意する();
    for (const now of ["10:00:00", "10:00:01", "10:00:02", "10:00:03"]) {
      await 実行する({
        effect: メールの要求を受け付ける({
          address: "taro@example.com",
          source: "203.0.113.1",
          kind: "sign-in",
        }),
        now: 時刻(now),
      });
    }

    await 問い合わせる();

    expect(届いたメール).toHaveLength(1);
  });
});
