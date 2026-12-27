import { Effect, Layer, ManagedRuntime } from "effect";
import { Hono } from "hono";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { invitations, mailRequests, users } from "#/db/schema";
import { MailSendError } from "#/domain/errors";
import { SignupPage } from "#/domain/invitation/signup-page";
import { MailLedger } from "#/domain/mail/ledger";
import { MailSender, type メール } from "#/domain/mail/sender";
import { 登録画面を用意する } from "#/infrastructure/invitation/signup-page";
import { DbClient } from "#/infrastructure/postgres/client";
import { InvitationRepositoryLive } from "#/infrastructure/postgres/invitation-repo";
import { メール台帳を作る } from "#/infrastructure/postgres/mail-ledger";
import type { DbClient as DrizzleDb } from "#/lib/db";
import { 境界エラーレスポンス } from "#/lib/http-error";
import { 出力を集める } from "#/utils/test/auth-scenario";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
} from "#/utils/test/setup-db";
import { invitationApp } from "./app";

const 送信 = vi.hoisted(() => ({ 失敗する: false }));
const 届いたメール = vi.hoisted((): メール[] => []);

vi.mock("#/infrastructure/runtime", () => {
  const TestDbLive = Layer.effect(
    DbClient,
    Effect.promise(() => テストDBを起動する()),
  );
  return {
    runtime: ManagedRuntime.make(
      Layer.mergeAll(
        Layer.succeed(MailSender, {
          送る: (mail) => {
            if (送信.失敗する) {
              return Effect.fail(
                new MailSendError({ message: `${mail.to} に送れない` }),
              );
            }
            届いたメール.push(mail);
            return Effect.void;
          },
        }),
        Layer.succeed(
          SignupPage,
          登録画面を用意する("https://app.example.com"),
        ),
        Layer.effect(
          MailLedger,
          DbClient.pipe(
            Effect.map((db) => メール台帳を作る({ db, secret: "test-secret" })),
          ),
        ),
        InvitationRepositoryLive,
      ).pipe(Layer.provide(TestDbLive)),
    ),
  };
});

const app = new Hono()
  .use("*", async (c, next) => {
    c.set("userId", "taro");
    await next();
  })
  .route("/invitation", invitationApp);
app.onError((error) => 境界エラーレスポンス(error));

const 招待する = (body: unknown) =>
  app.request("/invitation/create", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

describe("POST /invitation/create", () => {
  const ctx: { db?: DrizzleDb } = {};

  const テストDB = () => {
    if (!ctx.db) {
      throw new Error("テストDBが起動していない");
    }
    return ctx.db;
  };

  beforeAll(async () => {
    ctx.db = await テストDBを起動する();
  });

  beforeEach(async () => {
    await テストDBをリセットする(テストDB());
    届いたメール.length = 0;
    送信.失敗する = false;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await テストDBを削除する();
  });

  it("ログイン中の人の招待として送る", async () => {
    const response = await 招待する({ emailAddress: "hanako@example.com" });

    expect(response.status).toBe(200);
    expect(届いたメール).toMatchObject([{ to: "hanako@example.com" }]);
    expect(await テストDB().select().from(invitations)).toMatchObject([
      { email: "hanako@example.com", invitedBy: "taro" },
    ]);
  });

  it("登録済みのアドレスでも、未登録と同じ応答を返す", async () => {
    await テストDB()
      .insert(users)
      .values({ id: "u1", email: "registered@example.com", name: "花子" });

    const 応答 = await Promise.all(
      ["registered@example.com", "hanako@example.com"].map(
        async (emailAddress) => {
          const response = await 招待する({ emailAddress });
          return { status: response.status, body: await response.json() };
        },
      ),
    );

    expect(応答).toEqual([
      { status: 200, body: { message: "招待を作成しました" } },
      { status: 200, body: { message: "招待を作成しました" } },
    ]);
    expect(届いたメール.map(({ to }) => to)).toEqual(["hanako@example.com"]);
  });

  it("送信に失敗したら 500 を返し、アドレスを出さずに理由をログに残す", async () => {
    const 出力 = 出力を集める();
    送信.失敗する = true;

    const response = await 招待する({ emailAddress: "hanako@example.com" });

    expect(response.status).toBe(500);
    expect(出力.join("\n")).toContain("MailSendError");
    expect(出力.join("\n")).toContain("に送れない");
    expect(出力.join("\n")).not.toContain("hanako@");
  });

  it.each([{}, { emailAddress: "hanako@" }, { emailAddress: "" }])(
    "アドレスの形が違う %j は、記録せずに 400 で断る",
    async (body) => {
      const response = await 招待する(body);

      expect(response.status).toBe(400);
      expect(await テストDB().select().from(mailRequests)).toEqual([]);
    },
  );
});
