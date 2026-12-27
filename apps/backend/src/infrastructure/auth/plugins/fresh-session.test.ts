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
import { passkeys } from "#/db/schema";
import type { DbClient } from "#/lib/db";
import { テスト用の認証, 発行されたcookie } from "#/utils/test/auth";
import {
  出力を集める,
  呼ぶ,
  認証のテストデータ,
} from "#/utils/test/auth-scenario";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
} from "#/utils/test/setup-db";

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
  利用者を登録する,
  パスキーを登録する,
  セッションの作成をずらす,
  セッションを一度しか読めない間に行う,
  セッションを読めない間に行う,
} = 認証のテストデータ(テストDB);

describe("再確認を求める", () => {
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

  describe("再確認", () => {
    const 再確認が要る経路 = [
      { method: "GET", path: "/passkey/generate-register-options" },
      { method: "POST", path: "/passkey/verify-registration" },
      { method: "POST", path: "/passkey/delete-passkey" },
      { method: "POST", path: "/passkey/update-passkey" },
      { method: "POST", path: "/email-otp/request-email-change" },
      { method: "POST", path: "/email-otp/change-email" },
    ];
    const 本文 = {
      id: "passkey-1",
      name: "新しい名前",
      newEmail: "new@example.com",
      otp: "123456",
      response: {},
    };

    const 準備する = async () => {
      await 利用者を登録する("taro");
      await パスキーを登録する({ id: "passkey-1", userId: "taro" });
      const { auth, ログインする } = テスト用の認証(テストDB());
      return { auth, headers: await ログインする("taro@example.com") };
    };

    it.each(再確認が要る経路)(
      "ログインから 11 分たつと、cookie に前の状態が残っていても $path を断る",
      async ({ method, path }) => {
        const { auth, headers } = await 準備する();
        await セッションの作成をずらす({ now: 今, minutes: 11 });

        const { status, body } = await 呼ぶ({
          auth,
          method,
          path,
          headers,
          body: method === "GET" ? undefined : 本文,
        });

        expect(headers.get("cookie")).toContain("session_data");
        expect([status, body]).toEqual([
          403,
          expect.objectContaining({ code: "SESSION_NOT_FRESH" }),
        ]);
      },
    );

    it.each([
      { method: "GET", path: "/passkey/generate-register-options", want: 200 },
      { method: "POST", path: "/passkey/verify-registration", want: 400 },
      { method: "POST", path: "/passkey/delete-passkey", want: 200 },
      { method: "POST", path: "/passkey/update-passkey", want: 200 },
      { method: "POST", path: "/email-otp/request-email-change", want: 200 },
      { method: "POST", path: "/email-otp/change-email", want: 400 },
    ])(
      "ログインから 9 分なら、$path は再確認なしで進み、$want を返す",
      async ({ method, path, want }) => {
        const { auth, headers } = await 準備する();
        await セッションの作成をずらす({ now: 今, minutes: 9 });

        const { status } = await 呼ぶ({
          auth,
          method,
          path,
          headers,
          body: method === "GET" ? undefined : 本文,
        });

        expect(status).toBe(want);
      },
    );

    it.each(再確認が要る経路)(
      "ログインしていないと、$path は 401 を返す",
      async ({ method, path }) => {
        const { auth } = テスト用の認証(テストDB());

        const { status } = await 呼ぶ({
          auth,
          method,
          path,
          body: method === "GET" ? undefined : 本文,
        });

        expect(status).toBe(401);
      },
    );

    const ログインが要る経路 = [
      ...再確認が要る経路,
      { method: "GET", path: "/passkey/list-user-passkeys" },
    ];

    it.each(ログインが要る経路)(
      "セッションを読めないとき、$path は、ログアウトしたとは伝えずに 500 を返し、cookie を残す",
      async ({ method, path }) => {
        const 出力 = 出力を集める();
        const { auth, headers } = await 準備する();
        vi.setSystemTime(今.getTime() + 6 * 分);

        const { status, response } = await セッションを読めない間に行う(() =>
          呼ぶ({
            auth,
            method,
            path,
            headers,
            body: method === "GET" ? undefined : 本文,
          }),
        );

        expect(status).toBe(500);
        expect(response.headers.getSetCookie()).toEqual([]);
        expect(出力.join("\n")).toContain("42P01");
      },
    );

    it.each(再確認が要る経路)(
      "再確認の後でセッションを読めなくなったとき、$path は、ログアウトしたとは伝えない",
      async ({ method, path }) => {
        出力を集める();
        const { auth, headers } = await 準備する();

        const { status } = await セッションを一度しか読めない間に行う(() =>
          呼ぶ({
            auth,
            method,
            path,
            headers,
            body: method === "GET" ? undefined : 本文,
          }),
        );

        expect(status).not.toBe(401);
      },
    );

    it("期限を延ばす書き込みに失敗したとき、パスキーの一覧は、ログアウトしたとは伝えずに 500 を返す", async () => {
      出力を集める();
      const { auth, headers } = await 準備する();
      vi.setSystemTime(今.getTime() + 25 * 60 * 分);
      await テストDB().execute(
        sql`create function refuse_update() returns trigger language plpgsql as $$ begin raise exception 'refused'; end $$`,
      );
      await テストDB().execute(
        sql`create trigger refuse_update before update on sessions for each row execute function refuse_update()`,
      );
      onTestFinished(async () => {
        await テストDB().execute(sql`drop function refuse_update cascade`);
      });

      const { status } = await 呼ぶ({
        auth,
        method: "GET",
        path: "/passkey/list-user-passkeys",
        headers,
      });

      expect(status).toBe(500);
    });

    it.each([
      "/passkey/delete-passkey/",
      "//passkey/delete-passkey",
      "/passkey//delete-passkey",
      "/Passkey/Delete-Passkey",
      "/passkey/delete%2Dpasskey",
      "/passkey/delete-passkey?disableCookieCache=false&disableRefresh=true",
      "/passkey/delete-passkey#x",
      "/../auth/passkey/delete-passkey",
    ])("再確認が要る操作は、%s と書いても通らない", async (path) => {
      const { auth, headers } = await 準備する();
      await セッションの作成をずらす({ now: 今, minutes: 11 });

      const { status } = await 呼ぶ({ auth, path, headers, body: 本文 });

      expect([403, 404]).toContain(status);
      expect(await テストDB().select().from(passkeys)).toHaveLength(1);
    });

    it("認証の入口の外の書き方では、再確認が要る操作に届かない", async () => {
      const { auth, headers } = await 準備する();
      await セッションの作成をずらす({ now: 今, minutes: 11 });
      headers.set("content-type", "application/json");

      const response = await auth.handler(
        new Request("https://app.example.com/passkey/delete-passkey", {
          method: "POST",
          headers,
          body: JSON.stringify(本文),
        }),
      );

      expect(response.status).toBe(404);
      expect(await テストDB().select().from(passkeys)).toHaveLength(1);
    });

    it("使っていてセッションの期限が延びても、再確認までの時間は延びない", async () => {
      const { auth, headers } = await 準備する();
      vi.setSystemTime(今.getTime() + 25 * 60 * 分);
      const 延長 = await 呼ぶ({
        auth,
        method: "GET",
        path: "/get-session",
        headers,
      });
      const 延びたcookie = 発行されたcookie(延長.response);

      const { status } = await 呼ぶ({
        auth,
        path: "/passkey/delete-passkey",
        headers: { cookie: 延びたcookie },
        body: 本文,
      });

      expect(延びたcookie).toContain("session_token");
      expect(status).toBe(403);
    });
  });

  describe("パスキー", () => {
    it.each([
      { path: "/passkey/delete-passkey", body: { id: "hanako-key" } },
      {
        path: "/passkey/update-passkey",
        body: { id: "hanako-key", name: "乗っ取り" },
      },
    ])("ほかの人のパスキーには、$path が効かない", async ({ path, body }) => {
      await 利用者を登録する("taro");
      await 利用者を登録する("hanako");
      await パスキーを登録する({ id: "hanako-key", userId: "hanako" });
      const { auth, ログインする } = テスト用の認証(テストDB());
      const headers = await ログインする("taro@example.com");

      const { status } = await 呼ぶ({ auth, path, headers, body });

      expect(status).toBe(401);
      expect(
        await テストDB()
          .select({ id: passkeys.id, name: passkeys.name })
          .from(passkeys),
      ).toEqual([{ id: "hanako-key", name: "元の名前" }]);
    });

    it("一覧には、自分のパスキーだけが出る", async () => {
      await 利用者を登録する("taro");
      await 利用者を登録する("hanako");
      await パスキーを登録する({ id: "taro-key", userId: "taro" });
      await パスキーを登録する({ id: "hanako-key", userId: "hanako" });
      const { auth, ログインする } = テスト用の認証(テストDB());
      const headers = await ログインする("taro@example.com");

      const { response, body } = await 呼ぶ({
        auth,
        method: "GET",
        path: "/passkey/list-user-passkeys",
        headers,
      });

      expect(response.status).toBe(200);
      expect(JSON.parse(String(body))).toEqual([
        expect.objectContaining({ id: "taro-key", userId: "taro" }),
      ]);
    });

    it("追加では、画面のドメインに結び付け、本人確認と端末への保存を必須にする", async () => {
      await 利用者を登録する("taro");
      const { auth, ログインする } = テスト用の認証(テストDB());
      const headers = await ログインする("taro@example.com");

      const { body } = await 呼ぶ({
        auth,
        method: "GET",
        path: "/passkey/generate-register-options",
        headers,
      });

      expect(body).toMatchObject({
        rp: { id: "app.example.com", name: "PDCXA" },
        authenticatorSelection: {
          residentKey: "required",
          userVerification: "required",
        },
      });
    });

    it("ログインでは、本人確認を必須にする", async () => {
      const { auth } = テスト用の認証(テストDB());

      const { body } = await 呼ぶ({
        auth,
        method: "GET",
        path: "/passkey/generate-authenticate-options",
      });

      expect(body).toMatchObject({
        rpId: "app.example.com",
        userVerification: "required",
      });
    });
  });
});
