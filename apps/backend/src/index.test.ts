import { sql } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";
import { pdLikes, pds, sessions, users } from "#/db/schema";
import type { メール } from "#/domain/mail/sender";
import type { DbClient } from "#/lib/db";
import { 届いたコード, 発行されたcookie } from "#/utils/test/auth";
import { 出力を集める } from "#/utils/test/auth-scenario";
import { テスト用の画像の保存先 } from "#/utils/test/r2";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
} from "#/utils/test/setup-db";
import 入口 from "./index";

const 画面 = "https://app.example.com";
const 今 = new Date("2027-01-10T10:00:00Z");
const 分 = 60 * 1000;
const 日 = 24 * 60 * 分;

vi.hoisted(() => {
  vi.stubEnv("APP_URL", "https://app.example.com");
  vi.stubEnv(
    "BETTER_AUTH_SECRET",
    "test-only-secret-0123456789-abcdefghijklmnop",
  );
  vi.stubEnv("RESEND_API_KEY", "test-only-api-key");
  vi.stubEnv("SUPPORT_NOTIFY_ADDRESS", "staff@example.com");
});

const 送信 = vi.hoisted((): { 届いた: メール[] } => ({
  届いた: [],
}));

vi.mock("#/lib/db", async () => {
  const { テストDBを起動する } = await import("#/utils/test/setup-db");
  return { db: await テストDBを起動する() };
});

vi.mock("#/infrastructure/mail/resend-sender", async () => {
  const { Effect, Layer } = await import("effect");
  const { MailSender } = await import("#/domain/mail/sender");
  return {
    MailSenderLive: Layer.succeed(MailSender, {
      送る: (mail) => {
        送信.届いた.push(mail);
        return Effect.void;
      },
    }),
  };
});

const 上限なし: RateLimit = { limit: async () => ({ success: true }) };

const 回数を数える制限 = (上限: number): RateLimit => {
  const 回数 = new Map<string, number>();
  return {
    limit: async ({ key }) => {
      const 次 = (回数.get(key) ?? 0) + 1;
      回数.set(key, 次);
      return { success: 次 <= 上限 };
    },
  };
};

type 要求 = {
  path: string;
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
  制限?: RateLimit;
};

const 要求する = async ({
  path,
  method = "GET",
  headers = {},
  body,
  制限 = 上限なし,
}: 要求): Promise<Response> => {
  const 応答の後の処理: Promise<unknown>[] = [];
  const response = await 入口.fetch(
    new Request(`${画面}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { "content-type": "application/json" }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    {
      R2: テスト用の画像の保存先(),
      MENTION_SEARCH_LIMIT: 上限なし,
      AUTH_MAIL_LIMIT: 制限,
    },
    {
      waitUntil: (処理: Promise<unknown>) => {
        応答の後の処理.push(処理);
      },
      passThroughOnException: () => {},
      props: {},
    },
  );
  await Promise.all(応答の後の処理);
  return response;
};

const コードを要求する = ({
  email = "taro@example.com",
  source = "203.0.113.1",
  制限,
}: {
  email?: string;
  source?: string;
  制限?: RateLimit;
} = {}) =>
  要求する({
    path: "/api/auth/email-otp/send-verification-otp",
    method: "POST",
    headers: { origin: 画面, "cf-connecting-ip": source },
    body: { email, type: "sign-in" },
    制限,
  });

const cookieの名前 = (response: Response): string[] =>
  response.headers.getSetCookie().map((cookie) => cookie.split("=")[0]);

describe("API の入口", () => {
  const ctx: { db?: DbClient } = {};

  const テストDB = () => {
    if (!ctx.db) {
      throw new Error("テストDBが起動していない");
    }
    return ctx.db;
  };

  const ログインする = async (): Promise<string> => {
    await テストDB().insert(users).values({
      id: "taro",
      email: "taro@example.com",
      name: "太郎",
      userName: "taro_name",
    });
    await コードを要求する();
    const response = await 要求する({
      path: "/api/auth/sign-in/email-otp",
      method: "POST",
      headers: { origin: 画面 },
      body: {
        email: "taro@example.com",
        otp: 届いたコード({
          送られたメール: 送信.届いた,
          to: "taro@example.com",
        }),
      },
    });
    return 発行されたcookie(response);
  };

  const DBでセッションを読めない間に行う = async <T>(
    処理: () => Promise<T>,
  ): Promise<T> => {
    await テストDB().execute(
      sql`alter table sessions rename to sessions_hidden`,
    );
    try {
      return await 処理();
    } finally {
      await テストDB().execute(
        sql`alter table sessions_hidden rename to sessions`,
      );
    }
  };

  beforeAll(async () => {
    ctx.db = await テストDBを起動する();
  });

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: 今 });
    await テストDBをリセットする(テストDB());
    送信.届いた.length = 0;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await テストDBを削除する();
  });

  describe("ログインが要る経路", () => {
    it.each([
      ["GET", "/api/pd"],
      ["GET", "/api/user/me"],
      ["GET", "/api/notifications"],
      ["GET", "/api/repd"],
      ["POST", "/api/invitation/create"],
      ["GET", "/api/doc"],
      ["GET", "/api/no-such-path"],
      ["GET", "/pd/"],
      ["GET", "/"],
    ])("ログインしていなければ、%s %s は 401 で断る", async (method, path) => {
      const response = await 要求する({
        path,
        method,
        headers: { origin: 画面 },
      });

      expect(response.status).toBe(401);
    });

    it.each(["/api/pd", "/api/user/me", "/api/doc"])(
      "ログインしていれば、%s を読める",
      async (path) => {
        const cookie = await ログインする();

        const response = await 要求する({ path, headers: { cookie } });

        expect(response.status).toBe(200);
      },
    );

    it("でたらめな cookie では入れない", async () => {
      const response = await 要求する({
        path: "/api/pd",
        headers: {
          cookie: "__Secure-better-auth.session_token=fake.signature",
        },
      });

      expect(response.status).toBe(401);
    });

    it("期限の切れたセッションでは入れず、残った cookie を消す", async () => {
      const cookie = await ログインする();
      vi.setSystemTime(今.getTime() + 91 * 日);

      const response = await 要求する({
        path: "/api/pd",
        headers: { cookie },
      });

      expect(response.status).toBe(401);
      expect(response.headers.getSetCookie()).toContainEqual(
        expect.stringMatching(/session_token=;.*Max-Age=0/),
      );
    });

    it("ほかの端末から消されたセッションでは、遅くとも 5 分後には入れない", async () => {
      const cookie = await ログインする();
      await テストDB().delete(sessions);
      vi.setSystemTime(今.getTime() + 5 * 分 + 1000);

      const response = await 要求する({
        path: "/api/pd",
        headers: { cookie },
      });

      expect(response.status).toBe(401);
    });

    it("期限を延ばしている間にログアウトされたら、未ログインとして 401 で断る", async () => {
      const cookie = await ログインする();
      vi.setSystemTime(今.getTime() + 2 * 日);
      await テストDB().execute(
        sql`create function vanish_on_update() returns trigger language plpgsql as $$ begin return null; end $$`,
      );
      await テストDB().execute(
        sql`create trigger vanish_on_update before update on sessions for each row execute function vanish_on_update()`,
      );
      onTestFinished(async () => {
        await テストDB().execute(sql`drop function vanish_on_update cascade`);
      });

      const response = await 要求する({ path: "/api/pd", headers: { cookie } });

      expect(response.status).toBe(401);
    });

    it("セッションを確かめられないときは、未ログインとは伝えずに 500 を返し、理由をログに残す", async () => {
      const 出力 = 出力を集める();
      const cookie = await ログインする();
      vi.setSystemTime(今.getTime() + 6 * 分);

      const response = await DBでセッションを読めない間に行う(() =>
        要求する({ path: "/api/pd", headers: { cookie } }),
      );

      expect(response.status).toBe(500);
      expect(出力.join("\n")).toContain("sessions");
    });
  });

  describe("ログインが要らない経路", () => {
    it.each([
      ["GET", "/api/auth/get-session", 200],
      ["GET", "/api/avatar/no-such-icon", 404],
      ["POST", "/api/support/request", 400],
      ["GET", "/api/auth/no-such-path", 404],
      ["GET", "/api/support/no-such-path", 404],
      ["GET", "/api/avatar/a/b", 404],
    ])(
      "%s %s は、ログインを求めずに %i を返す",
      async (method, path, status) => {
        const response = await 要求する({
          path,
          method,
          headers: { origin: 画面 },
          body: method === "POST" ? {} : undefined,
        });

        expect(response.status).toBe(status);
      },
    );
  });

  describe("別のサイトからの要求", () => {
    const pdId = "0190d2c0-0000-7000-8000-000000000001";

    const いいねする = async (origin: Record<string, string>) => {
      const cookie = await ログインする();
      await テストDB()
        .insert(pds)
        .values({ id: pdId, content: "本文", createdAt: 今, userId: "taro" });
      return 要求する({
        path: "/api/pd/like",
        method: "PUT",
        headers: { cookie, ...origin },
        body: { pdId },
      });
    };

    it.each([
      ["別のサイト", { origin: "https://evil.example.net" }],
      ["送信元の分からない相手", {}],
    ])("%sからの書き込みは、ログイン中でも断る", async (_, origin) => {
      const response = await いいねする(origin);

      expect(response.status).toBe(403);
      expect(await テストDB().select().from(pdLikes)).toEqual([]);
    });

    it("画面からの書き込みは受け付ける", async () => {
      const response = await いいねする({ origin: 画面 });

      expect(response.status).toBe(201);
      expect(await テストDB().select().from(pdLikes)).toMatchObject([
        { targetPdId: pdId, userId: "taro" },
      ]);
    });

    it("ほかのサイトの画面に読み取りを許す知らせを付けない", async () => {
      const response = await 要求する({
        path: "/api/auth/get-session",
        headers: { origin: "https://evil.example.net" },
      });

      expect(response.headers.get("access-control-allow-origin")).toBeNull();
    });
  });

  describe("メールを送る要求の回数", () => {
    it("同じ接続元からコードを 1 分に 11 回要求すると、11 回目を断る", async () => {
      const 制限 = 回数を数える制限(10);
      const 応答: number[] = [];

      for (const [n] of Array.from({ length: 11 }).entries()) {
        const { status } = await コードを要求する({
          email: `nobody${n}@example.com`,
          制限,
        });
        応答.push(status);
      }

      expect(応答).toEqual([
        200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 429,
      ]);
    });

    it("上限に達した人がいても、ほかの接続元からは要求できる", async () => {
      const 制限 = 回数を数える制限(1);
      await コードを要求する({ source: "203.0.113.1", 制限 });

      const response = await コードを要求する({
        source: "198.51.100.7",
        制限,
      });

      expect(response.status).toBe(200);
    });

    it.each([
      "/api/auth/email-otp/send-verification-otp",
      "/api/auth/email-otp/request-email-change",
      "/api/support/request",
      "/api/invitation/create",
    ])("%s は、上限に達していれば、中身を見る前に断る", async (path) => {
      const response = await 要求する({
        path,
        method: "POST",
        headers: { origin: 画面 },
        body: {},
        制限: 回数を数える制限(0),
      });

      expect(response.status).toBe(429);
      expect(await response.json()).toMatchObject({
        code: "TOO_MANY_MAIL_REQUESTS",
      });
    });

    it("メールを送らない経路は、上限に達していても使える", async () => {
      const response = await 要求する({
        path: "/api/auth/get-session",
        制限: 回数を数える制限(0),
      });

      expect(response.status).toBe(200);
    });

    it("回数を確かめられないときは、要求を通し、ログに残す", async () => {
      const 出力 = 出力を集める();

      const response = await コードを要求する({
        制限: { limit: () => Promise.reject(new Error("接続できない")) },
      });

      expect(response.status).toBe(200);
      expect(出力.join("\n")).toContain("回数制限を確認できない");
    });
  });

  describe("セッションの延長", () => {
    it("ログインから 1 日より後に API を使うと、期限が 90 日後に延び、cookie も 90 日に戻る", async () => {
      const cookie = await ログインする();
      vi.setSystemTime(new Date("2027-01-11T10:00:01Z"));

      const response = await 要求する({
        path: "/api/pd",
        headers: { cookie },
      });

      expect(response.status).toBe(200);
      expect(
        await テストDB()
          .select({ expiresAt: sessions.expiresAt })
          .from(sessions),
      ).toEqual([{ expiresAt: new Date("2027-04-11T10:00:01Z") }]);
      expect(response.headers.getSetCookie()).toContainEqual(
        expect.stringMatching(/session_token=[^;]+;.*Max-Age=7776000/),
      );
    });

    it("延ばしたときの cookie は 2 つとも届き、次の要求に使える", async () => {
      const cookie = await ログインする();
      vi.setSystemTime(今.getTime() + 2 * 日);
      const 延長 = await 要求する({ path: "/api/pd", headers: { cookie } });

      const 次 = await 要求する({
        path: "/api/pd",
        headers: { cookie: 発行されたcookie(延長) },
      });

      expect([...new Set(cookieの名前(延長))].sort()).toEqual([
        "__Secure-better-auth.session_data",
        "__Secure-better-auth.session_token",
      ]);
      expect(次.status).toBe(200);
      expect(次.headers.getSetCookie()).toEqual([]);
    });

    it("延長は、API が入力の誤りで断るときも届く", async () => {
      const cookie = await ログインする();
      vi.setSystemTime(今.getTime() + 2 * 日);

      const response = await 要求する({
        path: "/api/pd/like",
        method: "PUT",
        headers: { cookie, origin: 画面 },
        body: {},
      });

      expect(response.status).toBe(400);
      expect(cookieの名前(response)).toContain(
        "__Secure-better-auth.session_token",
      );
    });

    it("ログインから 1 日たつまでは、5 分ごとの確かめ直しの cookie だけを配る", async () => {
      const cookie = await ログインする();
      vi.setSystemTime(今.getTime() + 6 * 分);

      const response = await 要求する({
        path: "/api/pd",
        headers: { cookie },
      });

      expect([...new Set(cookieの名前(response))]).toEqual([
        "__Secure-better-auth.session_data",
      ]);
      expect(発行されたcookie(response)).toContain("session_data=");
    });

    it("cookie を配る応答は、途中で保存させない", async () => {
      const cookie = await ログインする();
      vi.setSystemTime(今.getTime() + 2 * 日);

      const response = await 要求する({
        path: "/api/pd",
        headers: { cookie },
      });

      expect(response.headers.get("cache-control")).toBe("no-store");
    });
  });
});
