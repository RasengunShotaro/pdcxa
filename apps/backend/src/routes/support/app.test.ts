import { Effect, Layer, ManagedRuntime } from "effect";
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
import { mailRequests, users } from "#/db/schema";
import { MailSendError } from "#/domain/errors";
import { MailLedger } from "#/domain/mail/ledger";
import { MailSender, type メール } from "#/domain/mail/sender";
import { SupportNotifyAddress } from "#/domain/support/notify-address";
import { メールの文面を作る } from "#/infrastructure/mail/templates";
import { DbClient } from "#/infrastructure/postgres/client";
import { メール台帳を作る } from "#/infrastructure/postgres/mail-ledger";
import { SupportRegistrantDirectoryLive } from "#/infrastructure/postgres/support-registrant";
import { 通知先を用意する } from "#/infrastructure/support/notify-address";
import type { DbClient as DrizzleDb } from "#/lib/db";
import { 出力を集める } from "#/utils/test/auth-scenario";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
} from "#/utils/test/setup-db";
import { supportApp } from "./app";

const 送信 = vi.hoisted(() => {
  const 初期の送り方 = async (): Promise<void> => {};
  return { 初期の送り方, 送る: 初期の送り方 };
});
const 届いたメール = vi.hoisted((): メール[] => []);

vi.mock("#/infrastructure/runtime", () => {
  const TestDbLive = Layer.effect(
    DbClient,
    Effect.promise(() => テストDBを起動する()),
  );
  const TestMailLedgerLive = Layer.effect(
    MailLedger,
    DbClient.pipe(
      Effect.map((db) => メール台帳を作る({ db, secret: "test-secret" })),
    ),
  );
  return {
    runtime: ManagedRuntime.make(
      Layer.mergeAll(
        Layer.succeed(MailSender, {
          送る: (mail) =>
            Effect.tryPromise({
              try: async () => {
                await 送信.送る();
                届いたメール.push(mail);
              },
              catch: () => new MailSendError({ message: "送れない" }),
            }),
        }),
        Layer.succeed(
          SupportNotifyAddress,
          通知先を用意する("staff@example.com"),
        ),
        TestMailLedgerLive,
        SupportRegistrantDirectoryLive,
      ).pipe(Layer.provide(TestDbLive)),
    ),
  };
});

const anInquiry = (
  overrides: Partial<{ email: string; message: string }> = {},
) => ({
  email: "taro@example.com",
  message: "メールが見られません。",
  ...overrides,
});

const 実行環境の代わり = () => {
  const 応答の後の処理: Promise<unknown>[] = [];
  return {
    応答の後の処理,
    executionCtx: {
      waitUntil: (処理: Promise<unknown>) => {
        応答の後の処理.push(処理);
      },
      passThroughOnException: () => {},
      props: {},
    },
  };
};

const 要求を作る = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

const 問い合わせる = async (body: unknown) => {
  const { 応答の後の処理, executionCtx } = 実行環境の代わり();
  const response = await supportApp.request(
    "/request",
    要求を作る(body),
    {},
    executionCtx,
  );
  await Promise.all(応答の後の処理);
  return response;
};

const 応答の中身 = async (response: Response) => ({
  status: response.status,
  body: await response.text(),
  headers: [...response.headers],
});

const 登録済みと同じ応答 = { status: 204, body: "", headers: [] };

describe("POST /support/request", () => {
  const ctx: { db?: DrizzleDb } = {};

  const テストDB = () => {
    if (!ctx.db) {
      throw new Error("テストDBが起動していない");
    }
    return ctx.db;
  };

  const 利用者を登録する = ({
    email = "taro@example.com",
    name = "太郎 田中",
  }: {
    email?: string;
    name?: string;
  } = {}) => テストDB().insert(users).values({ id: "u1", email, name });

  beforeAll(async () => {
    ctx.db = await テストDBを起動する();
  });

  beforeEach(async () => {
    await テストDBをリセットする(テストDB());
    届いたメール.length = 0;
    送信.送る = 送信.初期の送り方;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await テストDBを削除する();
  });

  it("登録済みなら、空の本文で受け付け、運営に知らせる", async () => {
    await 利用者を登録する({ email: "taro@example.com" });

    const response = await 問い合わせる(
      anInquiry({ email: " Taro@Example.com " }),
    );

    expect(await 応答の中身(response)).toEqual(登録済みと同じ応答);
    expect(届いたメール).toMatchObject([
      { to: "staff@example.com", 登録アドレス: "taro@example.com" },
    ]);
  });

  it("未登録でも、登録済みと同じ応答を返し、運営には知らせない", async () => {
    const response = await 問い合わせる(
      anInquiry({ email: "nobody@example.com" }),
    );

    expect(await 応答の中身(response)).toEqual(登録済みと同じ応答);
    expect(届いたメール).toEqual([]);
  });

  it("上限を超えても、登録済みと同じ応答を返し、運営には知らせない", async () => {
    出力を集める();
    await 利用者を登録する();
    for (const message of ["1 回目", "2 回目", "3 回目"]) {
      await 問い合わせる(anInquiry({ message }));
    }

    const response = await 問い合わせる(anInquiry({ message: "4 回目" }));

    expect(await 応答の中身(response)).toEqual(登録済みと同じ応答);
    expect(届いたメール).toHaveLength(3);
  });

  it("送信に失敗しても、登録済みと同じ応答を返す", async () => {
    出力を集める();
    await 利用者を登録する();
    送信.送る = () => Promise.reject(new Error("届かない"));

    const response = await 問い合わせる(anInquiry());

    expect(await 応答の中身(response)).toEqual(登録済みと同じ応答);
  });

  it("送信の失敗は、アドレスと内容を出さずにログに残す", async () => {
    const 出力 = 出力を集める();
    await 利用者を登録する();
    送信.送る = () => Promise.reject(new Error("届かない"));

    await 問い合わせる(
      anInquiry({ email: "taro@example.com", message: "秘密の相談" }),
    );

    expect(出力.join("\n")).toContain("送れない");
    expect(出力.join("\n")).not.toMatch(/taro@|staff@|秘密の相談/);
  });

  it("利用者を探せないときは、アドレスと内容を出さずにログに残す", async () => {
    const 出力 = 出力を集める();
    vi.spyOn(テストDB(), "select").mockImplementation(() => {
      throw new Error(
        "Failed query: select from users\nparams: taro@example.com",
      );
    });

    const response = await 問い合わせる(
      anInquiry({ email: "taro@example.com", message: "秘密の相談" }),
    );

    expect(await 応答の中身(response)).toEqual(登録済みと同じ応答);
    expect(出力.join("\n")).toContain("Failed query");
    expect(出力.join("\n")).not.toMatch(/taro@|秘密の相談/);
  });

  it("運営への送信が終わるのを待たずに、応答を返す", async () => {
    await 利用者を登録する();
    const 送信の終わり = Promise.withResolvers<void>();
    送信.送る = () => 送信の終わり.promise;
    const { 応答の後の処理, executionCtx } = 実行環境の代わり();

    const response = await supportApp.request(
      "/request",
      要求を作る(anInquiry()),
      {},
      executionCtx,
    );
    const 応答の時点で届いた数 = 届いたメール.length;
    送信の終わり.resolve();
    await Promise.all(応答の後の処理);

    expect(response.status).toBe(204);
    expect(応答の時点で届いた数).toBe(0);
    expect(届いたメール).toHaveLength(1);
  });

  it("応答の後の処理を預ける先が無い環境でも、受け付けて運営に知らせる", async () => {
    await 利用者を登録する();

    const response = await supportApp.request(
      "/request",
      要求を作る(anInquiry()),
    );

    expect(response.status).toBe(204);
    await vi.waitFor(() => expect(届いたメール).toHaveLength(1));
  });

  it("名前と内容に書かれた HTML は、運営に届くメールで文字として見せる", async () => {
    await 利用者を登録する({ name: "<b>太郎</b>" });

    await 問い合わせる(
      anInquiry({ message: `<a href="https://evil.example">押す</a>` }),
    );

    const html = 届いたメール.map((mail) => メールの文面を作る(mail).html);
    expect(html).toEqual([expect.stringContaining("&lt;b&gt;太郎&lt;/b&gt;")]);
    expect(html).toEqual([
      expect.stringContaining(
        "&lt;a href=&quot;https://evil.example&quot;&gt;押す&lt;/a&gt;",
      ),
    ]);
  });

  it.each([
    ["500 文字", "あ".repeat(500)],
    ["前後の空白を除いて 500 文字", ` ${"あ".repeat(500)}\n`],
    ["絵文字 250 個", "😀".repeat(250)],
  ])("お問い合わせ内容が%sなら受け付ける", async (_, message) => {
    const response = await 問い合わせる(anInquiry({ message }));

    expect(response.status).toBe(204);
  });

  it.each([
    ["お問い合わせ内容が空", anInquiry({ message: "" })],
    ["お問い合わせ内容が空白だけ", anInquiry({ message: " \n　" })],
    ["お問い合わせ内容が 501 文字", anInquiry({ message: "あ".repeat(501) })],
    [
      "お問い合わせ内容が絵文字 251 個",
      anInquiry({ message: "😀".repeat(251) }),
    ],
    ["メールアドレスの形が違う", anInquiry({ email: "taro@" })],
    ["メールアドレスが無い", { message: "メールが見られません。" }],
  ])("%sなら、記録せずに 400 で断る", async (_, body) => {
    const response = await 問い合わせる(body);

    expect(response.status).toBe(400);
    expect(await テストDB().select().from(mailRequests)).toEqual([]);
  });

  it("本文が無ければ 400 で断る", async () => {
    const response = await supportApp.request("/request", { method: "POST" });

    expect(response.status).toBe(400);
  });
});
