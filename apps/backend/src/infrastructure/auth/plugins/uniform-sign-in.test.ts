import { sql } from "drizzle-orm";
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
import type { DbClient } from "#/lib/db";
import { テスト用の認証の依存, 届いたコード } from "#/utils/test/auth";
import {
  コードでログインする,
  コードを要求する,
  出力を集める,
  認証のテストデータ,
  違うコード,
} from "#/utils/test/auth-scenario";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
  呼び出しを数えるテストDBを作る,
} from "#/utils/test/setup-db";
import { type 認証の依存, 認証を作る } from "../create-auth";

const 今 = new Date("2027-01-10T10:00:00Z");
const 分 = 60 * 1000;

const ctx: { db?: DbClient } = {};

const テストDB = (): DbClient => {
  if (!ctx.db) {
    throw new Error("テストDBが起動していない");
  }
  return ctx.db;
};

const { コードの置き場所が無い間に行う, 利用者を登録する } =
  認証のテストデータ(テストDB);

const 差し替えた認証 = (overrides: Partial<認証の依存>) => {
  const { 依存, 送られたメール } = テスト用の認証の依存(テストDB());
  return { auth: 認証を作る({ ...依存, ...overrides }), 送られたメール };
};

describe("登録の有無を応答に出さない", () => {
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

  describe("コードの要求", () => {
    it("応答するまでの DB の呼び出しの回数は、登録済みと未登録で同じ", async () => {
      await 利用者を登録する("taro");
      const 応答までの回数 = async (email: string) => {
        const { db, 呼び出しの回数 } = 呼び出しを数えるテストDBを作る();
        const 後の処理: Promise<unknown>[] = [];
        const auth = 認証を作る({
          ...テスト用の認証の依存(db).依存,
          応答の後に行う: (処理) => {
            後の処理.push(処理);
          },
        });
        await コードを要求する({ auth, email });
        const 応答まで = 呼び出しの回数();
        await Promise.all(後の処理);
        return { 応答まで, 全体: 呼び出しの回数() };
      };

      const 登録済み = await 応答までの回数("taro@example.com");
      const 未登録 = await 応答までの回数("nobody@example.com");

      expect(登録済み.応答まで).toBe(未登録.応答まで);
      expect(登録済み.全体).toBeGreaterThan(登録済み.応答まで);
    });

    it.each([
      ["応答の後に回す先がある", true],
      ["応答の後に回す先がない", false],
    ])(
      "%sとき、コードを発行できなくても成功時と同じ応答を返し、伏せてログに残す",
      async (_, 回す先がある) => {
        const 出力 = 出力を集める();
        await 利用者を登録する("taro");
        const 後の処理: Promise<unknown>[] = [];
        const { auth, 送られたメール } = 差し替えた認証({
          応答の後に行う: 回す先がある
            ? (処理) => {
                後の処理.push(処理);
              }
            : undefined,
        });

        const { status, body } = await コードの置き場所が無い間に行う(
          async () => {
            const 応答 = await コードを要求する({
              auth,
              email: "taro@example.com",
            });
            await Promise.all(後の処理);
            return 応答;
          },
        );

        expect([status, body]).toEqual([200, { success: true }]);
        expect(送られたメール).toEqual([]);
        expect(出力.join("\n")).toContain("42P01");
        expect(出力.join("\n")).not.toContain("taro@example.com");
      },
    );
  });

  describe("ログインの応答の速さ", () => {
    const 待ちを見張る認証 = () => {
      const 順番: string[] = [];
      const 待つ時間: number[] = [];
      const { auth, 送られたメール } = 差し替えた認証({
        待つ: async (ミリ秒) => {
          待つ時間.push(ミリ秒);
          for (const _ of Array.from({ length: 30 })) {
            await テストDB().execute(sql`select 1`);
          }
          順番.push("最低時間が過ぎた");
        },
      });
      return { auth, 送られたメール, 順番, 待つ時間 };
    };

    it.each([
      ["登録済みで間違えた", "taro@example.com", 0, 0],
      ["登録済みで回数を超えた", "taro@example.com", 3, 0],
      ["登録済みで期限が切れた", "taro@example.com", 0, 6],
      ["未登録の", "nobody@example.com", 0, 0],
    ])(
      "%sときの失敗は、1 秒より前に返らない",
      async (_, email, 先に間違える回数, 経過) => {
        await 利用者を登録する("taro");
        const { auth, 順番, 待つ時間, 送られたメール } = 待ちを見張る認証();
        await コードを要求する({ auth, email: "taro@example.com" });
        const otp = 違うコード(
          届いたコード({ 送られたメール, to: "taro@example.com" }),
        );
        for (const _ of Array.from({ length: 先に間違える回数 })) {
          await コードでログインする({ auth, email, otp });
        }
        vi.setSystemTime(今.getTime() + 経過 * 分);
        順番.length = 0;

        const { status } = await コードでログインする({ auth, email, otp });
        順番.push("応答した");

        expect(status).toBe(400);
        expect(順番).toEqual(["最低時間が過ぎた", "応答した"]);
        expect(待つ時間.at(-1)).toBe(1000);
      },
    );

    it("DB の失敗による 500 は、1 秒より前に返らない", async () => {
      出力を集める();
      const { auth, 順番 } = 待ちを見張る認証();

      const { status } = await コードの置き場所が無い間に行う(() =>
        コードでログインする({
          auth,
          email: "taro@example.com",
          otp: "123456",
        }),
      );
      順番.push("応答した");

      expect(status).toBe(500);
      expect(順番).toEqual(["最低時間が過ぎた", "応答した"]);
    });

    it("正しいコードでのログインは、待たせない", async () => {
      await 利用者を登録する("taro");
      const { auth, 送られたメール } = 差し替えた認証({
        待つ: () => new Promise(() => {}),
      });
      const email = "taro@example.com";
      await コードを要求する({ auth, email });

      const { status } = await コードでログインする({
        auth,
        email,
        otp: 届いたコード({ 送られたメール, to: email }),
      });

      expect(status).toBe(200);
    });
  });
});
