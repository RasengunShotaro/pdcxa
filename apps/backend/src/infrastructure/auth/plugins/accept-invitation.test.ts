import { createHash } from "node:crypto";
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
import { invitations, sessions, users } from "#/db/schema";
import type { DbClient } from "#/lib/db";
import {
  テスト用の画面のURL,
  テスト用の認証,
  テスト用の認証の依存,
  発行されたcookie,
} from "#/utils/test/auth";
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
import { type Auth, type 認証の依存, 認証を作る } from "../create-auth";

const 今 = new Date("2027-01-10T10:00:00Z");
const 三十日後 = new Date("2027-02-09T10:00:00Z");
const トークン = "invitation-token-0123456789-abcdefghijklmnop";

const ctx: { db?: DbClient } = {};

const テストDB = (): DbClient => {
  if (!ctx.db) {
    throw new Error("テストDBが起動していない");
  }
  return ctx.db;
};

const { 利用者を登録する, 利用者のアドレス } = 認証のテストデータ(テストDB);

const 招待を残す = (overrides: Partial<typeof invitations.$inferInsert> = {}) =>
  テストDB()
    .insert(invitations)
    .values({
      email: "hanako@example.com",
      tokenHash: createHash("sha256").update(トークン).digest("hex"),
      invitedBy: "taro",
      expiresAt: 三十日後,
      createdAt: 今,
      ...overrides,
    });

const 使用済みの時刻 = async () =>
  (await テストDB().select().from(invitations)).map(
    ({ acceptedAt }) => acceptedAt,
  );

const aRegistration = (overrides: Record<string, unknown> = {}) => ({
  token: トークン,
  displayName: "花子 高橋",
  userName: "hanako",
  ...overrides,
});

const 登録する = ({
  auth,
  headers,
  ...overrides
}: { auth: Auth; headers?: HeadersInit } & Record<string, unknown>) =>
  呼ぶ({
    auth,
    path: "/invitation/accept",
    body: aRegistration(overrides),
    headers,
  });

const 招待を確かめる = ({ auth, body }: { auth: Auth; body: unknown }) =>
  呼ぶ({ auth, path: "/invitation/check", body });

const 差し替えた認証 = (overrides: Partial<認証の依存>) =>
  認証を作る({ ...テスト用の認証の依存(テストDB()).依存, ...overrides });

const 応答 = ({ status, code }: { status: number; code: string }) => [
  status,
  expect.objectContaining({ code }),
];

const 使えない招待: [
  string,
  Partial<typeof invitations.$inferInsert>,
  Record<string, unknown>,
][] = [
  ["トークンなし", {}, { token: undefined }],
  ["文字でないトークン", {}, { token: { $ne: "" } }],
  ["でたらめなトークン", {}, { token: "x".repeat(43) }],
  ["招待から 30 日と 1 秒", { expiresAt: new Date(今.getTime() - 1000) }, {}],
  ["無効化済み", { revokedAt: 今 }, {}],
];

describe("招待で登録する", () => {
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

  describe("招待を確かめる", () => {
    it("有効なトークンなら、招待のアドレスだけを返し、招待は使用済みにしない", async () => {
      await 招待を残す({ email: "hanako@example.com" });
      const { auth } = テスト用の認証(テストDB());

      const { status, body } = await 招待を確かめる({
        auth,
        body: { token: トークン },
      });

      expect([status, body]).toEqual([200, { email: "hanako@example.com" }]);
      expect(await 使用済みの時刻()).toEqual([null]);
    });

    it.each([
      ...使えない招待,
      ["使用済み", { acceptedAt: 今 }, {}] satisfies (typeof 使えない招待)[0],
    ])("%sなら、使えない招待として断る", async (_, 招待, 入力) => {
      await 招待を残す(招待);
      const { auth } = テスト用の認証(テストDB());

      const { status, body } = await 招待を確かめる({
        auth,
        body: { token: トークン, ...入力 },
      });

      expect([status, body]).toEqual(
        応答({ status: 400, code: "INVITATION_INVALID" }),
      );
    });

    it("本文が無くても、使えない招待として断る", async () => {
      const { auth } = テスト用の認証(テストDB());

      const { status, body } = await 招待を確かめる({ auth, body: undefined });

      expect([status, body]).toEqual(
        応答({ status: 400, code: "INVITATION_INVALID" }),
      );
    });
  });

  describe("登録", () => {
    it("有効なトークンなら、アドレスを確認済みの利用者ができ、招待は使用済みになる", async () => {
      await 招待を残す({ email: "hanako@example.com" });
      const { auth } = テスト用の認証(テストDB());

      const { status } = await 登録する({
        auth,
        displayName: "花子 高橋",
        userName: "Hanako_1",
      });

      expect(status).toBe(200);
      expect(await テストDB().select().from(users)).toMatchObject([
        {
          email: "hanako@example.com",
          emailVerified: true,
          name: "花子 高橋",
          userName: "Hanako_1",
          image: null,
          badges: [],
        },
      ]);
      expect(await 使用済みの時刻()).toEqual([今]);
    });

    it("同じアドレスへの未使用の招待がほかに残っていたら、それも使用済みにする", async () => {
      await 招待を残す({ email: "hanako@example.com" });
      await 招待を残す({ email: "hanako@example.com", tokenHash: "別" });
      const { auth } = テスト用の認証(テストDB());

      await 登録する({ auth });

      expect(await 使用済みの時刻()).toEqual([今, 今]);
    });

    it("返った cookie で、登録した人のセッションを取れる", async () => {
      await 招待を残す({ email: "hanako@example.com" });
      const { auth } = テスト用の認証(テストDB());
      const { response } = await 登録する({ auth, userName: "hanako" });

      const { body } = await 呼ぶ({
        auth,
        method: "GET",
        path: "/get-session",
        headers: { cookie: 発行されたcookie(response) },
      });

      expect(body).toMatchObject({
        user: { email: "hanako@example.com", userName: "hanako", badges: [] },
      });
    });

    it("応答の本文に、セッションのトークンを出さない", async () => {
      await 招待を残す();
      const { auth } = テスト用の認証(テストDB());

      const { body } = await 登録する({ auth });

      expect(body).toEqual({ success: true });
    });

    it("表示名は、前後の空白と見えない制御文字を取り除いて保存する", async () => {
      await 招待を残す();
      const { auth } = テスト用の認証(テストDB());

      await 登録する({ auth, displayName: " 花子\u202e 高橋\n" });

      expect(await テストDB().select().from(users)).toMatchObject([
        { name: "花子 高橋" },
      ]);
    });

    it("本文で送ったアドレスや権限は無視し、招待のアドレスで作る", async () => {
      await 招待を残す({ email: "hanako@example.com" });
      const { auth } = テスト用の認証(テストDB());

      await 登録する({
        auth,
        email: "evil@example.com",
        emailVerified: false,
        id: "taro",
        badges: ["admin"],
      });

      const saved = await テストDB().select().from(users);
      expect(saved).toMatchObject([
        { email: "hanako@example.com", emailVerified: true, badges: [] },
      ]);
      expect(saved.map(({ id }) => id)).not.toContain("taro");
    });

    it("ログイン中の別の人が登録すると、新しい人のセッションに替わる", async () => {
      await 利用者を登録する("taro");
      await 招待を残す({ email: "hanako@example.com" });
      const { auth, ログインする } = テスト用の認証(テストDB());
      const headers = await ログインする("taro@example.com");

      const { response } = await 登録する({ auth, headers });

      const { body } = await 呼ぶ({
        auth,
        method: "GET",
        path: "/get-session",
        headers: { cookie: 発行されたcookie(response) },
      });
      expect(body).toMatchObject({ user: { email: "hanako@example.com" } });
    });
  });

  describe("登録の拒否", () => {
    it.each(使えない招待)(
      "%sなら、使えない招待として断り、利用者は増えない",
      async (_, 招待, 入力) => {
        await 招待を残す(招待);
        const { auth } = テスト用の認証(テストDB());

        const { status, body } = await 登録する({ auth, ...入力 });

        expect([status, body]).toEqual(
          応答({ status: 400, code: "INVITATION_INVALID" }),
        );
        expect(await 利用者のアドレス()).toEqual([]);
      },
    );

    it.each([
      ["使用済み", { acceptedAt: 今 }],
      [
        "使用済みで、期限も切れた",
        { acceptedAt: 今, expiresAt: new Date(今.getTime() - 1000) },
      ],
    ])("%s招待なら、登録済みとして断る", async (_, 招待) => {
      await 招待を残す(招待);
      const { auth } = テスト用の認証(テストDB());

      const { status, body } = await 登録する({ auth });

      expect([status, body]).toEqual(
        応答({ status: 409, code: "ALREADY_REGISTERED" }),
      );
      expect(await 利用者のアドレス()).toEqual([]);
    });

    it.each([
      ["表示名が空白だけ", { displayName: " \u200b" }],
      ["表示名が 31 文字", { displayName: "あ".repeat(31) }],
      ["表示名が無い", { displayName: undefined }],
      ["ID が 3 文字", { userName: "abc" }],
      ["ID に使えない文字がある", { userName: "はなこさん" }],
      ["ID が文字でない", { userName: 12345 }],
    ])(
      "%sなら、プロフィールの誤りとして断り、招待は使用済みにしない",
      async (_, 入力) => {
        await 招待を残す();
        const { auth } = テスト用の認証(テストDB());

        const { status, body } = await 登録する({ auth, ...入力 });

        expect([status, body]).toEqual(
          応答({ status: 400, code: "INVALID_PROFILE" }),
        );
        expect(await 利用者のアドレス()).toEqual([]);
        expect(await 使用済みの時刻()).toEqual([null]);
      },
    );

    it("大文字と小文字だけが違う ID がすでにあれば断り、招待は使用済みにしない", async () => {
      await テストDB().insert(users).values({
        id: "taro",
        email: "taro@example.com",
        name: "太郎",
        userName: "taro",
      });
      await 招待を残す({ email: "hanako@example.com" });
      const { auth } = テスト用の認証(テストDB());

      const { status, body } = await 登録する({ auth, userName: "Taro" });

      expect([status, body]).toEqual(
        応答({ status: 409, code: "USER_NAME_TAKEN" }),
      );
      expect(await 利用者のアドレス()).toEqual(["taro@example.com"]);
      expect(await 使用済みの時刻()).toEqual([null]);
    });

    it("招待の後に、そのアドレスの人が登録済みになっていたら、登録済みとして断る", async () => {
      await 招待を残す({ email: "hanako@example.com" });
      await 利用者を登録する("hanako");
      const { auth } = テスト用の認証(テストDB());

      const { status, body } = await 登録する({ auth, userName: "another" });

      expect([status, body]).toEqual(
        応答({ status: 409, code: "ALREADY_REGISTERED" }),
      );
      expect(await テストDB().select().from(sessions)).toEqual([]);
    });
  });

  describe("同時の登録", () => {
    it.each([
      ["ID が同じ", "hanako"],
      ["ID が違う", "hanako_2"],
    ])(
      "同じトークンの 2 件は、%sとき、1 件だけ成功し、もう 1 件は登録済みになる",
      async (_, 二件目のID) => {
        await 招待を残す();
        const { auth } = テスト用の認証(テストDB());

        const 結果 = await Promise.all([
          登録する({ auth, userName: "hanako" }),
          登録する({ auth, userName: 二件目のID }),
        ]);

        expect(
          結果
            .map(({ status, body }) => ({ status, body }))
            .sort((a, b) => a.status - b.status),
        ).toEqual([
          { status: 200, body: { success: true } },
          {
            status: 409,
            body: expect.objectContaining({ code: "ALREADY_REGISTERED" }),
          },
        ]);
        expect(await 利用者のアドレス()).toEqual(["hanako@example.com"]);
      },
    );

    it("ID の重複が先に見つかっても、アドレスが登録済みなら、登録済みとして断る", async () => {
      await テストDB().execute(
        sql`alter table users drop constraint users_email_unique, add constraint users_email_unique unique (email)`,
      );
      onTestFinished(async () => {
        await テストDB().execute(sql`drop index users_user_name_lower_idx`);
        await テストDB().execute(
          sql`create unique index users_user_name_lower_idx on users using btree (lower(user_name))`,
        );
      });
      await 招待を残す({ email: "hanako@example.com" });
      await テストDB().insert(users).values({
        id: "先の人",
        email: "hanako@example.com",
        name: "花子",
        userName: "hanako",
      });
      const { auth } = テスト用の認証(テストDB());

      const { status, body } = await 登録する({ auth, userName: "hanako" });

      expect([status, body]).toEqual(
        応答({ status: 409, code: "ALREADY_REGISTERED" }),
      );
    });
  });

  describe("利用者を作った後の失敗", () => {
    const セッションを作れない間に行う = async <T>(
      処理: () => Promise<T>,
    ): Promise<T> => {
      await テストDB().execute(
        sql`create function refuse_insert() returns trigger language plpgsql as $$ begin raise exception 'refused'; end $$`,
      );
      await テストDB().execute(
        sql`create trigger refuse_insert before insert on sessions for each row execute function refuse_insert()`,
      );
      try {
        return await 処理();
      } finally {
        await テストDB().execute(sql`drop function refuse_insert cascade`);
      }
    };

    it("招待を使用済みにできなくても、ログイン済みにし、失敗を個人の情報なしでログに残す", async () => {
      const 出力 = 出力を集める();
      await 招待を残す({ email: "hanako@example.com" });
      const auth = 差し替えた認証({
        招待を使用済みにする: () =>
          Promise.reject(new Error(`hanako@example.com ${トークン} 書けない`)),
      });

      const { status, response } = await 登録する({ auth });

      expect(status).toBe(200);
      expect(発行されたcookie(response)).toContain("session_token=");
      expect(出力.join("\n")).toContain("招待を使用済みにできない");
      expect(出力.join("\n")).toContain("書けない");
      expect(出力.join("\n")).not.toMatch(/hanako@|invitation-token|花子/);
    });

    it("使用済みにできなかった招待でもう一度登録しようとすると、登録済みとして断る", async () => {
      出力を集める();
      await 招待を残す();
      const auth = 差し替えた認証({
        招待を使用済みにする: () => Promise.reject(new Error("書けない")),
      });
      await 登録する({ auth, userName: "hanako" });

      const { status, body } = await 登録する({ auth, userName: "another" });

      expect([status, body]).toEqual(
        応答({ status: 409, code: "ALREADY_REGISTERED" }),
      );
    });

    it("セッションを作れなければ 500 を返してログに残し、本人は後からメールのコードで入れる", async () => {
      const 出力 = 出力を集める();
      await 招待を残す({ email: "hanako@example.com" });
      const { auth, ログインする } = テスト用の認証(テストDB());

      const { status, response } = await セッションを作れない間に行う(() =>
        登録する({ auth }),
      );
      const headers = await ログインする("hanako@example.com");

      expect(status).toBe(500);
      expect(response.headers.getSetCookie()).toEqual([]);
      expect(headers.get("cookie")).toContain("session_token=");
      expect(await 使用済みの時刻()).toEqual([今]);
      expect(出力.join("\n")).toContain("登録した人のセッションを発行できない");
      expect(出力.join("\n")).not.toMatch(/hanako@|invitation-token|花子/);
    });
  });

  describe("別のサイトからの要求", () => {
    const 別サイト = "https://evil.example.net";

    const 別サイトから送る = ({
      auth,
      headers,
    }: {
      auth: Auth;
      headers: Record<string, string>;
    }) =>
      auth.handler(
        new Request(`${テスト用の画面のURL}/api/auth/invitation/accept`, {
          method: "POST",
          headers,
          body: JSON.stringify(aRegistration()),
        }),
      );

    it.each([
      ["fetch", { origin: 別サイト, "content-type": "application/json" }, 403],
      [
        "送信元を隠した fetch",
        { origin: "null", "content-type": "application/json" },
        403,
      ],
      [
        "送信元のサイトだけが分かる fetch",
        {
          "sec-fetch-site": "cross-site",
          "sec-fetch-mode": "cors",
          "content-type": "application/json",
        },
        403,
      ],
      ["フォーム", { origin: 別サイト, "content-type": "text/plain" }, 415],
      [
        "ブラウザが付けた情報のあるフォーム",
        {
          origin: 別サイト,
          "sec-fetch-site": "cross-site",
          "sec-fetch-mode": "navigate",
          "content-type": "application/x-www-form-urlencoded",
        },
        415,
      ],
    ])(
      "cookie の無い%sを断り、利用者を増やさない",
      async (_, headers, expected) => {
        出力を集める();
        await 招待を残す();
        const { auth } = テスト用の認証(テストDB());

        const response = await 別サイトから送る({ auth, headers });

        expect(response.status).toBe(expected);
        expect(response.headers.getSetCookie()).toEqual([]);
        expect(await 利用者のアドレス()).toEqual([]);
        expect(await 使用済みの時刻()).toEqual([null]);
      },
    );
  });
});
