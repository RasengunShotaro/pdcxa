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
import { mailRequests, sessions, verifications } from "#/db/schema";
import type { DbClient } from "#/lib/db";
import {
  テスト用の認証,
  テスト用の認証の依存,
  届いたコード,
} from "#/utils/test/auth";
import {
  コードでログインする,
  コードを要求する,
  出力を集める,
  呼ぶ,
  認証のテストデータ,
  違うコード,
} from "#/utils/test/auth-scenario";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
} from "#/utils/test/setup-db";
import { type Auth, type 認証の依存, 認証を作る } from "./create-auth";

const 今 = new Date("2027-01-10T10:00:00Z");
const 分 = 60 * 1000;

const ctx: { db?: DbClient } = {};

const テストDB = (): DbClient => {
  if (!ctx.db) {
    throw new Error("テストDBが起動していない");
  }
  return ctx.db;
};

const {
  コードの置き場所が無い間に行う,
  セッションを消せない間に行う,
  利用者を登録する,
  利用者のアドレス,
} = 認証のテストデータ(テストDB);

const 差し替えた認証 = (overrides: Partial<認証の依存>) => {
  const { 依存, 送られたメール } = テスト用の認証の依存(テストDB());
  return { auth: 認証を作る({ ...依存, ...overrides }), 送られたメール };
};

describe("認証を作る", () => {
  beforeAll(async () => {
    ctx.db = await テストDBを起動する();
  });

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: 今 });
    await テストDBをリセットする(テストDB());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await テストDBを削除する();
  });

  describe("入口", () => {
    it("未登録のアドレスでコードを要求しても、登録済みと同じ応答を返し、メールは送らない", async () => {
      await 利用者を登録する("taro");
      const { auth, 送られたメール } = テスト用の認証(テストDB());

      const 登録済み = await コードを要求する({
        auth,
        email: "taro@example.com",
      });
      const 未登録 = await コードを要求する({
        auth,
        email: "nobody@example.com",
      });

      expect([未登録.status, 未登録.body]).toEqual([200, { success: true }]);
      expect([登録済み.status, 登録済み.body]).toEqual([
        200,
        { success: true },
      ]);
      expect(送られたメール.map(({ to }) => to)).toEqual(["taro@example.com"]);
    });

    it("未登録のアドレスではログインできず、登録済みで間違えたときと同じ応答になり、利用者も増えない", async () => {
      await 利用者を登録する("taro");
      const { auth, 送られたメール } = テスト用の認証(テストDB());
      await コードを要求する({ auth, email: "taro@example.com" });
      await コードを要求する({ auth, email: "nobody@example.com" });
      const code = 届いたコード({ 送られたメール, to: "taro@example.com" });

      const 未登録 = await コードでログインする({
        auth,
        email: "nobody@example.com",
        otp: "123456",
      });
      const 間違い = await コードでログインする({
        auth,
        email: "taro@example.com",
        otp: 違うコード(code),
      });

      expect([未登録.status, 未登録.body]).toEqual([
        400,
        { code: "INVALID_OTP", message: "Invalid OTP" },
      ]);
      expect([間違い.status, 間違い.body]).toEqual([
        400,
        { code: "INVALID_OTP", message: "Invalid OTP" },
      ]);
      expect(await 利用者のアドレス()).toEqual(["taro@example.com"]);
    });

    it.each(["taro@example.com", "nobody@example.com"])(
      "ログイン以外の目的のコードは、%s が登録済みかどうかによらず同じ断り方をする",
      async (email) => {
        await 利用者を登録する("taro");
        const { auth, 送られたメール } = テスト用の認証(テストDB());

        const 結果 = await Promise.all(
          ["email-verification", "forget-password", "change-email", "x"].map(
            (type) => コードを要求する({ auth, email, type }),
          ),
        );

        expect(結果.map(({ status, body }) => ({ status, body }))).toEqual(
          Array.from({ length: 4 }, () => ({
            status: 400,
            body: { code: "INVALID_OTP_TYPE", message: "Invalid OTP type" },
          })),
        );
        expect(送られたメール).toEqual([]);
      },
    );

    const HTTPで呼べる経路 = (auth: Auth) =>
      Object.values(auth.api).flatMap((endpoint) => {
        const path: string | undefined = endpoint.path;
        const options: { method?: string | string[] } = endpoint.options;
        return path
          ? [options.method ?? "GET"].flat().map((method) => ({ method, path }))
          : [];
      });

    it("実際に呼ぶと 404 にならないのは、使うと決めた経路だけ", async () => {
      出力を集める();
      const { auth } = テスト用の認証(テストDB());

      const 結果 = await Promise.all(
        HTTPで呼べる経路(auth).map(async ({ method, path }) => {
          const { status } = await 呼ぶ({
            auth,
            method,
            path: path.replace(/:\w+/g, "google"),
            body: method === "GET" ? undefined : {},
          });
          return { 経路: `${method} ${path}`, status };
        }),
      );

      expect(
        結果
          .filter(({ status }) => status !== 404)
          .map(({ 経路 }) => 経路)
          .sort(),
      ).toEqual([
        "GET /get-session",
        "GET /passkey/generate-authenticate-options",
        "GET /passkey/generate-register-options",
        "GET /passkey/list-user-passkeys",
        "POST /email-otp/change-email",
        "POST /email-otp/request-email-change",
        "POST /email-otp/send-verification-otp",
        "POST /get-session",
        "POST /invitation/accept",
        "POST /invitation/check",
        "POST /passkey/delete-passkey",
        "POST /passkey/update-passkey",
        "POST /passkey/verify-authentication",
        "POST /passkey/verify-registration",
        "POST /sign-in/email-otp",
        "POST /sign-out",
      ]);
    });

    it("ライブラリが持つ経路が増えたら気づける", () => {
      const { auth } = テスト用の認証(テストDB());

      expect(
        [...new Set(HTTPで呼べる経路(auth).map(({ path }) => path))].sort(),
      ).toEqual([
        "/account-info",
        "/callback/:id",
        "/change-email",
        "/change-password",
        "/delete-user",
        "/delete-user/callback",
        "/email-otp/change-email",
        "/email-otp/check-verification-otp",
        "/email-otp/request-email-change",
        "/email-otp/request-password-reset",
        "/email-otp/reset-password",
        "/email-otp/send-verification-otp",
        "/email-otp/verify-email",
        "/error",
        "/forget-password/email-otp",
        "/get-access-token",
        "/get-session",
        "/invitation/accept",
        "/invitation/check",
        "/link-social",
        "/list-accounts",
        "/list-sessions",
        "/ok",
        "/passkey/delete-passkey",
        "/passkey/generate-authenticate-options",
        "/passkey/generate-register-options",
        "/passkey/list-user-passkeys",
        "/passkey/update-passkey",
        "/passkey/verify-authentication",
        "/passkey/verify-registration",
        "/refresh-token",
        "/request-password-reset",
        "/reset-password",
        "/reset-password/:token",
        "/revoke-other-sessions",
        "/revoke-session",
        "/revoke-sessions",
        "/send-verification-email",
        "/sign-in/email",
        "/sign-in/email-otp",
        "/sign-in/social",
        "/sign-out",
        "/sign-up/email",
        "/unlink-account",
        "/update-session",
        "/update-user",
        "/verify-email",
        "/verify-password",
      ]);
    });

    it.each([
      "/sign-up/email",
      "/sign-up/email/",
      "//sign-up/email",
      "/Sign-Up/Email",
      "/sign-up/email?x=1",
      "/sign-up%2Femail",
      "/update-user",
      "/update-user/",
    ])("閉じた経路は、%s と書いても 404 で、利用者は増えない", async (path) => {
      const { auth } = テスト用の認証(テストDB());

      const { status } = await 呼ぶ({
        auth,
        path,
        body: {
          email: "nobody@example.com",
          password: "password1234",
          name: "だれか",
        },
      });

      expect(status).toBe(404);
      expect(await 利用者のアドレス()).toEqual([]);
    });

    it("ログイン中でも、別のサイトからの要求は断る", async () => {
      出力を集める();
      await 利用者を登録する("taro");
      const { auth, ログインする } = テスト用の認証(テストDB());
      const headers = await ログインする("taro@example.com");
      headers.set("origin", "https://evil.example.net");

      const { status } = await 呼ぶ({ auth, path: "/sign-out", headers });

      expect(status).toBe(403);
      expect(await テストDB().select().from(sessions)).toHaveLength(1);
    });
  });

  describe("メールのコード", () => {
    it("大文字と前後の空白を含むアドレスで要求しても、そろえたアドレスで入れる", async () => {
      await 利用者を登録する("taro");
      const { auth, 送られたメール } = テスト用の認証(テストDB());
      await コードを要求する({ auth, email: " Taro@Example.com " });

      const { status } = await コードでログインする({
        auth,
        email: "taro@example.com",
        otp: 届いたコード({ 送られたメール, to: "taro@example.com" }),
      });

      expect(status).toBe(200);
    });

    it("コードは 6 桁の数字で届く", async () => {
      await 利用者を登録する("taro");
      const { auth, 送られたメール } = テスト用の認証(テストDB());

      await コードを要求する({ auth, email: "taro@example.com" });

      expect(送られたメール).toEqual([
        {
          kind: "sign-in",
          to: "taro@example.com",
          code: expect.stringMatching(/^\d{6}$/),
        },
      ]);
    });

    it("再送すると、古いコードでは入れず、新しいコードで入れる", async () => {
      await 利用者を登録する("taro");
      const { auth, 送られたメール } = テスト用の認証(テストDB());
      const email = "taro@example.com";
      const 届くまで要求する = async (前のコード?: string): Promise<string> => {
        await コードを要求する({ auth, email });
        const code = 届いたコード({ 送られたメール, to: email });
        return code === 前のコード ? 届くまで要求する(前のコード) : code;
      };
      const 古いコード = await 届くまで要求する();
      const 新しいコード = await 届くまで要求する(古いコード);

      const 古い = await コードでログインする({ auth, email, otp: 古いコード });
      const 新しい = await コードでログインする({
        auth,
        email,
        otp: 新しいコード,
      });

      expect([古い.status, 新しい.status]).toEqual([400, 200]);
    });

    it("1 回使ったコードは、2 度使えない", async () => {
      await 利用者を登録する("taro");
      const { auth, 送られたメール } = テスト用の認証(テストDB());
      const email = "taro@example.com";
      await コードを要求する({ auth, email });
      const otp = 届いたコード({ 送られたメール, to: email });

      const 最初 = await コードでログインする({ auth, email, otp });
      const 次 = await コードでログインする({ auth, email, otp });

      expect([最初.status, 次.status]).toEqual([200, 400]);
    });

    it.each([
      [299, 200],
      [301, 400],
    ])("要求から %i 秒後のコードには %i を返す", async (経過, 期待) => {
      await 利用者を登録する("taro");
      const { auth, 送られたメール } = テスト用の認証(テストDB());
      const email = "taro@example.com";
      await コードを要求する({ auth, email });
      vi.setSystemTime(今.getTime() + 経過 * 1000);

      const { status } = await コードでログインする({
        auth,
        email,
        otp: 届いたコード({ 送られたメール, to: email }),
      });

      expect(status).toBe(期待);
    });

    it("3 回間違えると、正しいコードでも入れない", async () => {
      await 利用者を登録する("taro");
      const { auth, 送られたメール } = テスト用の認証(テストDB());
      const email = "taro@example.com";
      await コードを要求する({ auth, email });
      const code = 届いたコード({ 送られたメール, to: email });
      for (const _ of [1, 2, 3]) {
        await コードでログインする({ auth, email, otp: 違うコード(code) });
      }

      const { status } = await コードでログインする({ auth, email, otp: code });

      expect(status).toBe(400);
      expect(await テストDB().select().from(sessions)).toEqual([]);
    });

    it.each([
      ["3 回間違えた後", { 間違い: 3, 経過: 0 }],
      ["期限が切れた後", { 間違い: 0, 経過: 6 }],
    ])(
      "%sの応答からも、登録の有無は分からない",
      async (_, { 間違い, 経過 }) => {
        await 利用者を登録する("taro");
        const { auth, 送られたメール } = テスト用の認証(テストDB());
        await コードを要求する({ auth, email: "taro@example.com" });
        await コードを要求する({ auth, email: "nobody@example.com" });
        const otp = 違うコード(
          届いたコード({ 送られたメール, to: "taro@example.com" }),
        );
        const 試す = async (email: string) => {
          for (const _ of Array.from({ length: 間違い })) {
            await コードでログインする({ auth, email, otp });
          }
          const { status, body } = await コードでログインする({
            auth,
            email,
            otp,
          });
          return { status, body };
        };
        vi.setSystemTime(今.getTime() + 経過 * 分);

        const 登録済み = await 試す("taro@example.com");
        const 未登録 = await 試す("nobody@example.com");

        expect(登録済み).toEqual(未登録);
      },
    );

    it("DB には、送ったコードをそのまま残さない", async () => {
      await 利用者を登録する("taro");
      const { auth, 送られたメール } = テスト用の認証(テストDB());

      await コードを要求する({ auth, email: "taro@example.com" });

      const rows = await テストDB().select().from(verifications);
      expect(rows).toHaveLength(1);
      expect(rows[0].value).not.toContain(
        届いたコード({ 送られたメール, to: "taro@example.com" }),
      );
    });
  });

  describe("送りすぎの防止", () => {
    const 五回要求する = async ({
      auth,
      email,
    }: {
      auth: Auth;
      email: string;
    }) => {
      for (const _ of [1, 2, 3, 4, 5]) {
        await コードを要求する({ auth, email });
      }
    };

    it("6 回目の要求は断り、5 回目に届いたコードではまだ入れる", async () => {
      await 利用者を登録する("taro");
      const { auth, 送られたメール } = テスト用の認証(テストDB());
      const email = "taro@example.com";
      await 五回要求する({ auth, email });

      const 六回目 = await コードを要求する({ auth, email });
      const ログイン = await コードでログインする({
        auth,
        email,
        otp: 届いたコード({ 送られたメール, to: email }),
      });

      expect([六回目.status, 六回目.body]).toEqual([
        429,
        expect.objectContaining({ code: "TOO_MANY_MAIL_REQUESTS" }),
      ]);
      expect(ログイン.status).toBe(200);
    });

    it("同時に 30 件届いても、上限の 5 件だけを受け付けて送り、残りを断る", async () => {
      await 利用者を登録する("taro");
      const { auth, 送られたメール } = テスト用の認証(テストDB());

      const 結果 = await Promise.all(
        Array.from({ length: 30 }, () =>
          コードを要求する({ auth, email: "taro@example.com" }),
        ),
      );

      const 件数 = (期待: number) =>
        結果.filter(({ status }) => status === 期待).length;
      expect({ 受け付けた: 件数(200), 断った: 件数(429) }).toEqual({
        受け付けた: 5,
        断った: 25,
      });
      expect(送られたメール).toHaveLength(5);
    });

    it("ほかの接続元から同時に大量の要求が来ても、本人の要求は受け付ける", async () => {
      await 利用者を登録する("taro");
      const { auth } = テスト用の認証(テストDB());
      const 要求する = (source: string) =>
        コードを要求する({ auth, email: "taro@example.com", source });

      const [, 本人] = await Promise.all([
        Promise.all(
          Array.from({ length: 30 }, () => 要求する("198.51.100.66")),
        ),
        要求する("203.0.113.1"),
      ]);

      expect(本人.status).toBe(200);
    });

    it("未登録のアドレスへの 6 回目の要求も断る", async () => {
      const { auth } = テスト用の認証(テストDB());
      await 五回要求する({ auth, email: "nobody@example.com" });

      const { status, body } = await コードを要求する({
        auth,
        email: "NOBODY@example.com ",
      });

      expect([status, body]).toEqual([
        429,
        expect.objectContaining({ code: "TOO_MANY_MAIL_REQUESTS" }),
      ]);
    });

    it("別の接続元からなら、6 回目も受け付ける", async () => {
      await 利用者を登録する("taro");
      const { auth } = テスト用の認証(テストDB());
      await 五回要求する({ auth, email: "taro@example.com" });

      const { status } = await コードを要求する({
        auth,
        email: "taro@example.com",
        source: "203.0.113.2",
      });

      expect(status).toBe(200);
    });

    it("接続元が分からない要求は、転送元の名乗りを変えても同じ接続元として数える", async () => {
      const { auth } = テスト用の認証(テストDB());
      const 要求する = (名乗り: string) =>
        呼ぶ({
          auth,
          path: "/email-otp/send-verification-otp",
          body: { email: "taro@example.com", type: "sign-in" },
          headers: { "x-forwarded-for": 名乗り },
        });
      for (const n of [1, 2, 3, 4, 5]) {
        await 要求する(`203.0.113.${n}`);
      }

      const { status } = await 要求する("203.0.113.6");

      expect(status).toBe(429);
    });
  });

  describe("メールの送信", () => {
    it.each([
      ["送信先の失敗", new Error("送信を断られた")],
      ["文面を作る処理の不具合", new TypeError("不具合")],
    ])("%sでも、応答は成功時と同じ", async (_, error) => {
      出力を集める();
      await 利用者を登録する("taro");
      const { auth } = 差し替えた認証({
        メールを送る: () => Promise.reject(error),
      });

      const { status, body } = await コードを要求する({
        auth,
        email: "taro@example.com",
      });

      expect([status, body]).toEqual([200, { success: true }]);
    });

    it("送信の失敗は、宛先とコードを除いてログに残す", async () => {
      const 出力 = 出力を集める();
      const コード: string[] = [];
      await 利用者を登録する("taro");
      const { auth } = 差し替えた認証({
        メールを送る: (mail) => {
          const code = "code" in mail ? mail.code : "";
          コード.push(code);
          return Promise.reject(new Error(`${mail.to}に${code}を送れない`));
        },
      });

      await コードを要求する({ auth, email: "taro@example.com" });

      const 全文 = 出力.join("\n");
      expect(全文).toContain("sign-in");
      expect(全文).toContain("を送れない");
      expect(全文).not.toContain("taro@example.com");
      expect(全文).not.toContain(コード[0]);
    });

    it("応答の後に回す先があれば、送信が終わるのを待たずに応答する", async () => {
      await 利用者を登録する("taro");
      const 送信 = Promise.withResolvers<void>();
      const 後の処理: Promise<unknown>[] = [];
      const { auth } = 差し替えた認証({
        メールを送る: () => 送信.promise,
        応答の後に行う: (処理) => {
          後の処理.push(処理);
        },
      });

      const { status } = await コードを要求する({
        auth,
        email: "taro@example.com",
      });

      expect(status).toBe(200);
      expect(後の処理).toHaveLength(1);
      送信.resolve();
      await Promise.all(後の処理);
    });

    it("応答の後に回した送信が失敗しても、回した先には失敗を伝えない", async () => {
      出力を集める();
      await 利用者を登録する("taro");
      const 後の処理: Promise<unknown>[] = [];
      const { auth } = 差し替えた認証({
        メールを送る: () => Promise.reject(new Error("送れない")),
        応答の後に行う: (処理) => {
          後の処理.push(処理);
        },
      });

      await コードを要求する({ auth, email: "taro@example.com" });

      await expect(Promise.all(後の処理)).resolves.toHaveLength(1);
    });

    it("送れたコードのメールは、台帳で送信済みになる", async () => {
      await 利用者を登録する("taro");
      const { auth } = テスト用の認証(テストDB());

      await コードを要求する({ auth, email: "taro@example.com" });
      await コードを要求する({ auth, email: "nobody@example.com" });

      const rows = await テストDB()
        .select({ sentAt: mailRequests.sentAt })
        .from(mailRequests)
        .orderBy(mailRequests.id);
      expect(rows).toEqual([{ sentAt: 今 }, { sentAt: null }]);
    });
  });

  describe("ログ", () => {
    it("DB の失敗は 500 になり、メールアドレスをログにも応答にも出さない", async () => {
      const 出力 = 出力を集める();
      const { auth } = テスト用の認証(テストDB());

      const { status, body } = await コードの置き場所が無い間に行う(() =>
        コードでログインする({
          auth,
          email: "taro@example.com",
          otp: "123456",
        }),
      );

      expect([status, body]).toEqual([500, ""]);
      expect(出力.join("\n")).toContain("42P01");
      expect(出力.join("\n")).not.toContain("taro@example.com");
    });
  });

  describe("セッション", () => {
    const セッションを取る = ({
      auth,
      headers,
    }: {
      auth: Auth;
      headers: Headers;
    }) => 呼ぶ({ auth, method: "GET", path: "/get-session", headers });

    it("ログインすると、90 日のセッションと利用者の情報を取れる", async () => {
      await 利用者を登録する("taro");
      const { auth, ログインする } = テスト用の認証(テストDB());
      const headers = await ログインする("taro@example.com");

      const { body } = await セッションを取る({ auth, headers });

      expect(body).toMatchObject({
        session: { userId: "taro", expiresAt: "2027-04-10T10:00:00.000Z" },
        user: {
          id: "taro",
          email: "taro@example.com",
          userName: "taro_name",
          badges: [],
        },
      });
    });

    it("配る cookie は、HTTPS だけで送り、画面のスクリプトから読めず、別のサイトからの送信に付かない", async () => {
      await 利用者を登録する("taro");
      const { auth, 送られたメール } = テスト用の認証(テストDB());
      const email = "taro@example.com";
      await コードを要求する({ auth, email });

      const { response } = await コードでログインする({
        auth,
        email,
        otp: 届いたコード({ 送られたメール, to: email }),
      });

      const cookies = response.headers.getSetCookie().map((cookie) => {
        const [名前と値, ...属性] = cookie.split("; ");
        return {
          名前: 名前と値.split("=")[0],
          守り: 属性
            .filter((name) => /^(HttpOnly|Secure|SameSite=)/.test(name))
            .sort(),
        };
      });
      expect(cookies).toEqual([
        {
          名前: "__Secure-better-auth.session_token",
          守り: ["HttpOnly", "SameSite=Lax", "Secure"],
        },
        {
          名前: "__Secure-better-auth.session_data",
          守り: ["HttpOnly", "SameSite=Lax", "Secure"],
        },
      ]);
    });

    it("cookie には秘密を伏せずに入るので、残す利用者の情報を画面に見せてよいものに限る", async () => {
      await 利用者を登録する("taro");
      const { ログインする } = テスト用の認証(テストDB());

      const headers = await ログインする("taro@example.com");

      const [, 値 = ""] =
        /session_data=([^;]+)/.exec(headers.get("cookie") ?? "") ?? [];
      const { session }: { session: { session: object; user: object } } =
        JSON.parse(Buffer.from(値, "base64url").toString());
      expect({
        session: Object.keys(session.session).sort(),
        user: Object.keys(session.user).sort(),
      }).toEqual({
        session: [
          "createdAt",
          "expiresAt",
          "id",
          "ipAddress",
          "token",
          "updatedAt",
          "userAgent",
          "userId",
        ],
        user: [
          "badges",
          "createdAt",
          "email",
          "emailVerified",
          "id",
          "image",
          "name",
          "updatedAt",
          "userName",
        ],
      });
    });

    it("cookie に残った状態は 5 分で切れ、消えたセッションでは入れなくなる", async () => {
      await 利用者を登録する("taro");
      const { auth, ログインする } = テスト用の認証(テストDB());
      const headers = await ログインする("taro@example.com");
      await テストDB().delete(sessions);

      const すぐ = await セッションを取る({ auth, headers });
      vi.setSystemTime(今.getTime() + 5 * 分 + 1000);
      const 五分後 = await セッションを取る({ auth, headers });

      expect(すぐ.body).toMatchObject({ user: { id: "taro" } });
      expect(五分後.body).toBe("null");
    });

    it("ログアウトすると、セッションが DB から消える", async () => {
      await 利用者を登録する("taro");
      const { auth, ログインする } = テスト用の認証(テストDB());
      const headers = await ログインする("taro@example.com");

      const { status } = await 呼ぶ({ auth, path: "/sign-out", headers });

      expect(status).toBe(200);
      expect(await テストDB().select().from(sessions)).toEqual([]);
    });

    it("ログアウトでセッションを消せなかったら、失敗と伝え、cookie も残す", async () => {
      出力を集める();
      await 利用者を登録する("taro");
      const { auth, ログインする } = テスト用の認証(テストDB());
      const headers = await ログインする("taro@example.com");

      const { status, response } = await セッションを消せない間に行う(() =>
        呼ぶ({ auth, path: "/sign-out", headers }),
      );

      expect(status).toBe(500);
      expect(response.headers.getSetCookie()).toEqual([]);
    });

    it("セッションがもう無いときのログアウトは、成功と伝えて cookie を消す", async () => {
      await 利用者を登録する("taro");
      const { auth, ログインする } = テスト用の認証(テストDB());
      const headers = await ログインする("taro@example.com");
      await テストDB().delete(sessions);

      const { status, response } = await 呼ぶ({
        auth,
        path: "/sign-out",
        headers,
      });

      expect(status).toBe(200);
      expect(response.headers.getSetCookie()).toContainEqual(
        expect.stringMatching(/session_token=;.*Max-Age=0/),
      );
    });

    it("ログインしていない人のログアウトは、成功と伝える", async () => {
      const { auth } = テスト用の認証(テストDB());

      const { status } = await 呼ぶ({ auth, path: "/sign-out" });

      expect(status).toBe(200);
    });
  });
});
