import { eq, sql } from "drizzle-orm";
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
import { mailRequests, sessions, users } from "#/db/schema";
import type { DbClient } from "#/lib/db";
import {
  テスト用の認証,
  テスト用の認証の依存,
  届いたコード,
  発行されたcookie,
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
import { type 認証の依存, 認証を作る } from "../create-auth";

const 今 = new Date("2027-01-10T10:00:00Z");

const ctx: { db?: DbClient } = {};

const テストDB = (): DbClient => {
  if (!ctx.db) {
    throw new Error("テストDBが起動していない");
  }
  return ctx.db;
};

const { セッションを消せない間に行う, 利用者を登録する, 利用者のアドレス } =
  認証のテストデータ(テストDB);

const アドレスの変更を始める = async ({
  認証: { auth, 送られたメール, ログインする },
  email,
  newEmail,
}: {
  認証: ReturnType<typeof テスト用の認証>;
  email: string;
  newEmail: string;
}) => {
  const headers = await ログインする(email);
  const 要求 = await 呼ぶ({
    auth,
    path: "/email-otp/request-email-change",
    body: { newEmail },
    headers,
  });
  return {
    headers,
    要求,
    届いた: () => 届いたコード({ 送られたメール, to: newEmail }),
  };
};

describe("メールアドレスの変更を守る", () => {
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

  describe("メールアドレスの変更", () => {
    it("ほかの人のアドレスなら、上限を数える前に断り、メールを送らない", async () => {
      await 利用者を登録する("taro");
      await 利用者を登録する("hanako");
      const { auth, 送られたメール, ログインする } = テスト用の認証(テストDB());
      const headers = await ログインする("taro@example.com");
      const 要求の前 = 送られたメール.length;

      const { status, body } = await 呼ぶ({
        auth,
        path: "/email-otp/request-email-change",
        headers,
        body: { newEmail: " Hanako@Example.com" },
      });

      expect([status, body]).toEqual([
        409,
        expect.objectContaining({ code: "EMAIL_TAKEN" }),
      ]);
      expect(送られたメール).toHaveLength(要求の前);
      expect(
        await テストDB()
          .select()
          .from(mailRequests)
          .where(eq(mailRequests.kind, "change-email")),
      ).toEqual([]);
    });

    it("今と同じアドレスは断り、上限には数えない", async () => {
      await 利用者を登録する("taro");
      const { 要求 } = await アドレスの変更を始める({
        認証: テスト用の認証(テストDB()),
        email: "taro@example.com",
        newEmail: "taro@example.com",
      });

      expect(要求.status).toBe(400);
      expect(
        await テストDB()
          .select()
          .from(mailRequests)
          .where(eq(mailRequests.kind, "change-email")),
      ).toEqual([]);
    });

    it("同じ新しいアドレスへの 6 回目の要求は断る", async () => {
      await 利用者を登録する("taro");
      const { auth, ログインする } = テスト用の認証(テストDB());
      const headers = await ログインする("taro@example.com");
      const 要求する = () =>
        呼ぶ({
          auth,
          path: "/email-otp/request-email-change",
          headers,
          body: { newEmail: "new@example.com" },
        });
      for (const _ of [1, 2, 3, 4, 5]) {
        await 要求する();
      }

      const { status, body } = await 要求する();

      expect([status, body]).toEqual([
        429,
        expect.objectContaining({ code: "TOO_MANY_MAIL_REQUESTS" }),
      ]);
    });

    const 最初の送信だけ失敗する認証 = (
      応答の後に行う?: 認証の依存["応答の後に行う"],
    ) => {
      const { 依存, 送られたメール } = テスト用の認証の依存(テストDB());
      const 送れなかったコード: string[] = [];
      const auth = 認証を作る({
        ...依存,
        応答の後に行う,
        メールを送る: (mail) => {
          if (mail.kind === "change-email" && 送れなかったコード.length === 0) {
            送れなかったコード.push(mail.code);
            return Promise.reject(
              new Error(`${mail.to}に${mail.code}を送れない`),
            );
          }
          return 依存.メールを送る(mail);
        },
      });
      return { auth, 送られたメール, 送れなかったコード };
    };

    it.each([
      ["応答の後に回す先がある", (_: Promise<unknown>) => {}],
      ["応答の後に回す先がない", undefined],
    ])(
      "%sとき、コードを送れなかったことを、詳細を出さずに伝える",
      async (_, 応答の後に行う) => {
        const 出力 = 出力を集める();
        await 利用者を登録する("taro");
        const { auth, 送れなかったコード } = 最初の送信だけ失敗する認証(
          応答の後に行う,
        );
        const { ログインする } = テスト用の認証(テストDB());

        const { status, body } = await 呼ぶ({
          auth,
          path: "/email-otp/request-email-change",
          headers: await ログインする("taro@example.com"),
          body: { newEmail: "new@example.com" },
        });

        expect([status, body]).toEqual([
          502,
          { code: "MAIL_SEND_FAILED", message: "Failed to send mail" },
        ]);
        const ログ = 出力.join("\n");
        expect(ログ).toContain("change-email");
        expect(ログ).not.toContain("new@example.com");
        expect(ログ).not.toContain(送れなかったコード[0]);
      },
    );

    it("コードを送れなかった後にもう一度要求すると、新しく届いたコードで変更できる", async () => {
      出力を集める();
      await 利用者を登録する("taro");
      const { auth, 送られたメール } = 最初の送信だけ失敗する認証();
      const { ログインする } = テスト用の認証(テストDB());
      const headers = await ログインする("taro@example.com");
      const newEmail = "new@example.com";
      const 要求する = () =>
        呼ぶ({
          auth,
          path: "/email-otp/request-email-change",
          headers,
          body: { newEmail },
        });
      const 最初 = await 要求する();
      const 次 = await 要求する();

      const { status } = await 呼ぶ({
        auth,
        path: "/email-otp/change-email",
        headers,
        body: { newEmail, otp: 届いたコード({ 送られたメール, to: newEmail }) },
      });

      expect([最初.status, 次.status, status]).toEqual([502, 200, 200]);
      expect(await 利用者のアドレス()).toEqual(["new@example.com"]);
    });

    it("変更すると、旧アドレスへ 1 通知らせ、今のセッションだけを残す", async () => {
      await 利用者を登録する("taro");
      await 利用者を登録する("hanako");
      const 認証 = テスト用の認証(テストDB());
      const { auth, 送られたメール, ログインする } = 認証;
      await ログインする("taro@example.com");
      await ログインする("hanako@example.com");
      const { headers, 届いた } = await アドレスの変更を始める({
        認証,
        email: "taro@example.com",
        newEmail: "new@example.com",
      });

      const { status } = await 呼ぶ({
        auth,
        path: "/email-otp/change-email",
        headers,
        body: { newEmail: " New@Example.com", otp: 届いた() },
      });

      expect(status).toBe(200);
      expect(await 利用者のアドレス()).toEqual([
        "hanako@example.com",
        "new@example.com",
      ]);
      expect(
        送られたメール.filter(({ kind }) => kind === "email-changed"),
      ).toEqual([{ kind: "email-changed", to: "taro@example.com" }]);
      const 残ったセッション = await テストDB()
        .select({ userId: sessions.userId, token: sessions.token })
        .from(sessions)
        .orderBy(sessions.userId);
      expect(残ったセッション.map(({ userId }) => userId)).toEqual([
        "hanako",
        "taro",
      ]);
      expect(headers.get("cookie")).toContain(残ったセッション[1].token);
    });

    it("変更の応答で配る cookie には、新しいアドレスが入る", async () => {
      await 利用者を登録する("taro");
      const 認証 = テスト用の認証(テストDB());
      const { headers, 届いた } = await アドレスの変更を始める({
        認証,
        email: "taro@example.com",
        newEmail: "new@example.com",
      });
      const { response } = await 呼ぶ({
        auth: 認証.auth,
        path: "/email-otp/change-email",
        headers,
        body: { newEmail: "new@example.com", otp: 届いた() },
      });

      const { body } = await 呼ぶ({
        auth: 認証.auth,
        method: "GET",
        path: "/get-session",
        headers: { cookie: 発行されたcookie(response) },
      });

      expect(body).toMatchObject({ user: { email: "new@example.com" } });
    });

    it("旧アドレスへの通知は、上限に達していても送り、台帳で送信済みにする", async () => {
      await 利用者を登録する("taro");
      const 認証 = テスト用の認証(テストDB());
      const { headers, 届いた } = await アドレスの変更を始める({
        認証,
        email: "taro@example.com",
        newEmail: "new@example.com",
      });
      for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
        for (const _ of [1, 2]) {
          await コードを要求する({
            auth: 認証.auth,
            email: "taro@example.com",
            source: `192.0.2.${n}`,
          });
        }
      }

      await 呼ぶ({
        auth: 認証.auth,
        path: "/email-otp/change-email",
        headers,
        body: { newEmail: "new@example.com", otp: 届いた() },
      });

      expect(
        await テストDB()
          .select({ sentAt: mailRequests.sentAt })
          .from(mailRequests)
          .where(eq(mailRequests.kind, "email-changed")),
      ).toEqual([{ sentAt: 今 }]);
      expect(認証.送られたメール.at(-1)).toEqual({
        kind: "email-changed",
        to: "taro@example.com",
      });
    });

    it("旧アドレスへの通知に失敗しても、変更は取り消さない", async () => {
      出力を集める();
      await 利用者を登録する("taro");
      const 元 = テスト用の認証の依存(テストDB());
      const auth = 認証を作る({
        ...元.依存,
        メールを送る: (mail) =>
          mail.kind === "email-changed"
            ? Promise.reject(new Error("送れない"))
            : 元.依存.メールを送る(mail),
        要求を受け付ける: (request) =>
          request.kind === "email-changed"
            ? Promise.reject(new Error("記録できない"))
            : 元.依存.要求を受け付ける(request),
      });
      const { ログインする } = テスト用の認証(テストDB());
      const headers = await ログインする("taro@example.com");
      const body = { newEmail: "new@example.com" };
      await 呼ぶ({
        auth,
        path: "/email-otp/request-email-change",
        headers,
        body,
      });

      const { status } = await 呼ぶ({
        auth,
        path: "/email-otp/change-email",
        headers,
        body: {
          ...body,
          otp: 届いたコード({
            送られたメール: 元.送られたメール,
            to: "new@example.com",
          }),
        },
      });

      expect(status).toBe(200);
      expect(await 利用者のアドレス()).toEqual(["new@example.com"]);
    });

    it.each([
      ["別の人", { 使う人: "hanako", 使うアドレス: "new@example.com" }],
      ["別のアドレス", { 使う人: "taro", 使うアドレス: "x@example.com" }],
    ])(
      "変更のコードは、%sには使えない",
      async (_, { 使う人, 使うアドレス }) => {
        await 利用者を登録する("taro");
        await 利用者を登録する("hanako");
        const 認証 = テスト用の認証(テストDB());
        const { 届いた } = await アドレスの変更を始める({
          認証,
          email: "taro@example.com",
          newEmail: "new@example.com",
        });
        const headers = await 認証.ログインする(`${使う人}@example.com`);

        const { status } = await 呼ぶ({
          auth: 認証.auth,
          path: "/email-otp/change-email",
          headers,
          body: { newEmail: 使うアドレス, otp: 届いた() },
        });

        expect(status).toBe(400);
        expect(await 利用者のアドレス()).toEqual([
          "hanako@example.com",
          "taro@example.com",
        ]);
      },
    );

    it("コードを要求した後に、ほかの人がそのアドレスを使い始めたら断る", async () => {
      await 利用者を登録する("taro");
      const 認証 = テスト用の認証(テストDB());
      const { headers, 届いた } = await アドレスの変更を始める({
        認証,
        email: "taro@example.com",
        newEmail: "new@example.com",
      });
      await 利用者を登録する("new");

      const { status, body } = await 呼ぶ({
        auth: 認証.auth,
        path: "/email-otp/change-email",
        headers,
        body: { newEmail: "new@example.com", otp: 届いた() },
      });

      expect([status, body]).toEqual([
        409,
        expect.objectContaining({ code: "EMAIL_TAKEN" }),
      ]);
    });

    const アドレスを書くと同時に別のログインが済む間に行う = async <T>(
      処理: () => Promise<T>,
    ): Promise<T> => {
      await テストDB().execute(
        sql`create function login_on_update() returns trigger language plpgsql as $$ begin insert into sessions (id, token, user_id, expires_at, updated_at) values ('late', 'late-token', new.id, now() + interval '90 days', now()); return new; end $$`,
      );
      await テストDB().execute(
        sql`create trigger login_on_update after update on users for each row execute function login_on_update()`,
      );
      try {
        return await 処理();
      } finally {
        await テストDB().execute(sql`drop function login_on_update cascade`);
      }
    };

    it("変更している間に旧アドレスのコードで入ったセッションを残さない", async () => {
      const { 変更する, 届いた } = await ほかの端末がある状態で変更を始める();

      const { status } = await アドレスを書くと同時に別のログインが済む間に行う(
        () => 変更する(届いた()),
      );

      expect(status).toBe(200);
      const 残り = await テストDB().select().from(sessions);
      expect(残り).toHaveLength(1);
      expect(残り.map(({ id }) => id)).not.toContain("late");
    });

    it("アドレスを書いた後のセッションの整理に失敗したら、ログに残し、変更は成功と伝える", async () => {
      const 出力 = 出力を集める();
      await 利用者を登録する("taro");
      const 認証 = テスト用の認証(テストDB());
      const { headers, 届いた } = await アドレスの変更を始める({
        認証,
        email: "taro@example.com",
        newEmail: "new@example.com",
      });

      const { status } = await セッションを消せない間に行う(() =>
        アドレスを書くと同時に別のログインが済む間に行う(() =>
          呼ぶ({
            auth: 認証.auth,
            path: "/email-otp/change-email",
            headers,
            body: { newEmail: "new@example.com", otp: 届いた() },
          }),
        ),
      );

      expect(status).toBe(200);
      expect(await 利用者のアドレス()).toEqual(["new@example.com"]);
      expect(出力.join("\n")).toContain("ほかのセッションを消せない");
    });

    const ほかの端末がある状態で変更を始める = async () => {
      await 利用者を登録する("taro");
      const 認証 = テスト用の認証(テストDB());
      await 認証.ログインする("taro@example.com");
      const newEmail = "new@example.com";
      const { headers, 届いた } = await アドレスの変更を始める({
        認証,
        email: "taro@example.com",
        newEmail,
      });
      const 変更する = (otp: string) =>
        呼ぶ({
          auth: 認証.auth,
          path: "/email-otp/change-email",
          headers,
          body: { newEmail, otp },
        });
      const もう一度要求する = () =>
        呼ぶ({
          auth: 認証.auth,
          path: "/email-otp/request-email-change",
          headers,
          body: { newEmail },
        });
      const 通知 = () =>
        認証.送られたメール.filter(({ kind }) => kind === "email-changed");
      return { 変更する, もう一度要求する, 届いた, 通知 };
    };

    it("コードが間違っていたら、ほかの端末のセッションを消さない", async () => {
      const { 変更する, 届いた } = await ほかの端末がある状態で変更を始める();

      const { status } = await 変更する(違うコード(届いた()));

      expect(status).toBe(400);
      expect(await テストDB().select().from(sessions)).toHaveLength(2);
    });

    it("ほかの端末のセッションを消せなかったら、アドレスを変えず、旧アドレスにも知らせない", async () => {
      出力を集める();
      const { 変更する, 届いた, 通知 } =
        await ほかの端末がある状態で変更を始める();

      const { status } = await セッションを消せない間に行う(() =>
        変更する(届いた()),
      );

      expect(status).toBe(500);
      expect(await 利用者のアドレス()).toEqual(["taro@example.com"]);
      expect(通知()).toEqual([]);
    });

    it("ほかの端末のセッションを消せなかった後、もう一度要求すれば、変更も整理も通知もできる", async () => {
      出力を集める();
      const { 変更する, もう一度要求する, 届いた, 通知 } =
        await ほかの端末がある状態で変更を始める();
      await セッションを消せない間に行う(() => 変更する(届いた()));
      await もう一度要求する();

      const { status } = await 変更する(届いた());

      expect(status).toBe(200);
      expect(await 利用者のアドレス()).toEqual(["new@example.com"]);
      expect(await テストDB().select().from(sessions)).toHaveLength(1);
      expect(通知()).toEqual([
        { kind: "email-changed", to: "taro@example.com" },
      ]);
    });

    it("変更した後は、旧アドレスに届いていたログインのコードでは入れない", async () => {
      await 利用者を登録する("taro");
      const 認証 = テスト用の認証(テストDB());
      const { headers, 届いた } = await アドレスの変更を始める({
        認証,
        email: "taro@example.com",
        newEmail: "new@example.com",
      });
      await コードを要求する({ auth: 認証.auth, email: "taro@example.com" });
      const 旧アドレスのコード = 届いたコード({
        送られたメール: 認証.送られたメール,
        to: "taro@example.com",
      });
      await 呼ぶ({
        auth: 認証.auth,
        path: "/email-otp/change-email",
        headers,
        body: { newEmail: "new@example.com", otp: 届いた() },
      });

      const { status } = await コードでログインする({
        auth: 認証.auth,
        email: "taro@example.com",
        otp: 旧アドレスのコード,
      });

      expect(await 利用者のアドレス()).toEqual(["new@example.com"]);
      expect(status).toBe(400);
    });

    it("確認をすり抜けて同時に同じアドレスになろうとしたら、後の人を断り、旧アドレスにも知らせない", async () => {
      const 出力 = 出力を集める();
      await 利用者を登録する("taro");
      const 認証 = テスト用の認証(テストDB());
      await 認証.ログインする("taro@example.com");
      const { headers, 届いた } = await アドレスの変更を始める({
        認証,
        email: "taro@example.com",
        newEmail: "new@example.com",
      });
      const 確定前の登録 = Promise.withResolvers<void>();
      const 登録した = Promise.withResolvers<void>();
      const 先の人 = テストDB().transaction(async (tx) => {
        await tx.insert(users).values({
          id: "hanako",
          email: "new@example.com",
          name: "花子",
        });
        登録した.resolve();
        await 確定前の登録.promise;
      });
      await 登録した.promise;

      const 後の人 = 呼ぶ({
        auth: 認証.auth,
        path: "/email-otp/change-email",
        headers,
        body: { newEmail: "new@example.com", otp: 届いた() },
      });
      await vi
        .waitFor(async () => {
          const 待ち = await テストDB().execute(
            sql`select 1 from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'`,
          );
          expect(待ち).toHaveLength(1);
        })
        .finally(() => 確定前の登録.resolve());
      await 先の人;
      const { status, body } = await 後の人;

      expect([status, body]).toEqual([
        409,
        expect.objectContaining({ code: "EMAIL_TAKEN" }),
      ]);
      expect(await 利用者のアドレス()).toEqual([
        "new@example.com",
        "taro@example.com",
      ]);
      expect(認証.送られたメール.map(({ kind }) => kind)).not.toContain(
        "email-changed",
      );
      expect(出力.join("\n")).not.toContain("new@example.com");
    });
  });
});
