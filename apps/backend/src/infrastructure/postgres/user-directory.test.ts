import { Effect, Layer, Result } from "effect";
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
import { users } from "#/db/schema";
import { UserNotFoundError } from "#/domain/errors";
import { メンション候補を選ぶ } from "#/domain/mention/candidates";
import { UserDirectory } from "#/domain/user/service";
import type { DbClient as DrizzleDb } from "#/lib/db";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
} from "#/utils/test/setup-db";
import { DbClient } from "./client";
import { UserDirectoryLive } from "./user-directory";

type 登録する利用者 = Partial<typeof users.$inferInsert> & { id: string };

const aUser = (overrides: 登録する利用者) => ({
  email: `${overrides.id}@example.com`,
  name: "花子 高橋",
  userName: overrides.id,
  ...overrides,
});

const JSが空白とみなす文字 = Array.from({ length: 0xffff }, (_, code) =>
  String.fromCharCode(code + 1),
).filter((character) => /\s/.test(character));

describe("UserDirectoryLive", () => {
  const ctx: { db?: DrizzleDb } = {};

  const テストDB = () => {
    if (!ctx.db) {
      throw new Error("テストDBが起動していない");
    }
    return ctx.db;
  };

  const 登録する = (...registered: 登録する利用者[]) =>
    テストDB().insert(users).values(registered.map(aUser));

  const 実行する = <A, E>(
    use: (directory: UserDirectory["Service"]) => Effect.Effect<A, E>,
  ) =>
    Effect.runPromise(
      UserDirectory.pipe(
        Effect.flatMap(use),
        Effect.provide(
          UserDirectoryLive.pipe(
            Layer.provide(Layer.succeed(DbClient, テストDB())),
          ),
        ),
      ),
    );

  const 文字列で探す = (query: string) =>
    実行する((directory) => directory.文字列で探す(query));

  const 見つかったID = async (query: string) =>
    (await 文字列で探す(query)).map(({ id }) => id);

  beforeAll(async () => {
    ctx.db = await テストDBを起動する();
  });

  beforeEach(async () => {
    await テストDBをリセットする(テストDB());
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await テストDBを削除する();
  });

  describe("ユーザー名で取得する", () => {
    it("大文字と小文字の違いを無視して、その人の詳細を返す", async () => {
      await 登録する({
        id: "u1",
        name: "太郎 田中",
        userName: "taro",
        image: "0f3c.jpg",
        badges: ["originator"],
      });

      const result = await 実行する((directory) =>
        directory.ユーザー名で取得する("TARO"),
      );

      expect(result).toEqual({
        id: "u1",
        displayName: "太郎 田中",
        imageUrl: "/api/avatar/0f3c.jpg",
        userName: "taro",
        badges: ["originator"],
      });
    });

    it("アイコンを設定していない人の imageUrl は null にする", async () => {
      await 登録する({ id: "u1", userName: "Taro" });

      const result = await 実行する((directory) =>
        directory.ユーザー名で取得する("taro"),
      );

      expect(result.imageUrl).toBeNull();
    });

    it("いない人は見つからないものとして失敗する", async () => {
      await 登録する({ id: "u1", userName: "taro" });

      const result = await 実行する((directory) =>
        Effect.result(directory.ユーザー名で取得する("tar")),
      );

      expect(result).toEqual(
        Result.fail(new UserNotFoundError({ userName: "tar" })),
      );
    });
  });

  describe("ユーザー名一覧で取得する", () => {
    it("大文字と小文字の違いを無視して、指定した人だけを返す", async () => {
      await 登録する(
        { id: "u2", userName: "Hanako" },
        { id: "u1", userName: "taro" },
        { id: "u3", userName: "jiro" },
      );

      const result = await 実行する((directory) =>
        directory.ユーザー名一覧で取得する(["TARO", "hanako", "ghost"]),
      );

      expect(result.map(({ id }) => id)).toEqual(["u1", "u2"]);
    });

    it("指定が無ければ DB を読まずに空で返す", async () => {
      const select = vi.spyOn(テストDB(), "select");

      const result = await 実行する((directory) =>
        directory.ユーザー名一覧で取得する([]),
      );

      expect(result).toEqual([]);
      expect(select).not.toHaveBeenCalled();
    });
  });

  describe("ユーザーID一覧で取得する", () => {
    it("指定した人だけを返す", async () => {
      await 登録する({ id: "u2" }, { id: "u1" }, { id: "u3" });

      const result = await 実行する((directory) =>
        directory.ユーザーID一覧で取得する(["u2", "u1", "ghost"]),
      );

      expect(result.map(({ id }) => id)).toEqual(["u1", "u2"]);
    });

    it("指定が無ければ DB を読まずに空で返す", async () => {
      const select = vi.spyOn(テストDB(), "select");

      const result = await 実行する((directory) =>
        directory.ユーザーID一覧で取得する([]),
      );

      expect(result).toEqual([]);
      expect(select).not.toHaveBeenCalled();
    });
  });

  describe("文字列で探す", () => {
    it.each(["田中太郎", "太郎田中", "田中", "中太", "tar", "ＴＡＲ"])(
      "%s で同じ人を見つける",
      async (query) => {
        await 登録する(
          { id: "u1", name: "太郎 田中", userName: "taro" },
          { id: "u2", name: "花子 高橋", userName: "hanako" },
        );

        expect(await 見つかったID(query)).toEqual(["u1"]);
      },
    );

    it("空白の無い表示名も見つける", async () => {
      await 登録する({ id: "u1", name: "田中太郎" });

      expect(await 見つかったID("田中太郎")).toEqual(["u1"]);
    });

    it("名前を区切る空白の種類によらず、正順でも逆順でも見つける", async () => {
      const 登録した人 = JSが空白とみなす文字.map((空白, index) => ({
        id: `u${String(index).padStart(2, "0")}`,
        name: `太郎${空白}田中`,
      }));
      await 登録する(...登録した人);
      const 全員 = 登録した人.map(({ id }) => id);

      expect(await 見つかったID("太郎田中")).toEqual(全員);
      expect(await 見つかったID("田中太郎")).toEqual(全員);
    });

    it.each(["ジョン太郎田中", "田中太郎ジョン"])(
      "3 つに分かれた名前を %s で見つける",
      async (query) => {
        await 登録する({ id: "u1", name: "ジョン 太郎　田中" });

        expect(await 見つかったID(query)).toEqual(["u1"]);
      },
    );

    it.each([
      ["%", "percent"],
      ["％", "percent"],
      ["_", "underscore"],
      ["＿", "underscore"],
      ["\\", "backslash"],
    ])("%s は、その文字を含む人だけに当たる", async (query, expected) => {
      await 登録する(
        { id: "percent", name: "100%" },
        { id: "underscore", name: "花子", userName: "hana_ko" },
        { id: "backslash", name: "a\\b" },
        { id: "other", name: "太郎" },
      );

      expect(await 見つかったID(query)).toEqual([expected]);
    });

    it("最大 100 人を、毎回同じ順番で返す", async () => {
      const 登録した人 = Array.from({ length: 101 }, (_, index) => ({
        id: `u${String(index).padStart(3, "0")}`,
        name: "太郎 田中",
      }));
      await 登録する(...登録した人.toReversed());

      expect(await 見つかったID("田中")).toEqual(
        登録した人.slice(0, 100).map(({ id }) => id),
      );
    });

    it("100 人を超えて当たっても、メンション候補の上位になる人を落とさない", async () => {
      await 登録する(
        ...Array.from({ length: 100 }, (_, index) => ({
          id: `a${index}`,
          name: "Tanaka",
          userName: null,
        })),
        ...Array.from({ length: 100 }, (_, index) => ({
          id: `b${index}`,
          userName: `mota${index}`,
        })),
        { id: "y-name", name: "Ken Tanaka", userName: "ken" },
        { id: "z-handle", userName: "taro" },
      );

      const 候補 = メンション候補を選ぶ({
        users: await 文字列で探す("ta"),
        query: "ta",
        自分のID: "me",
      });

      expect(候補.slice(0, 2).map(({ id }) => id)).toEqual([
        "z-handle",
        "y-name",
      ]);
    });

    it("メールアドレスだけに一致した人は返さない", async () => {
      await 登録する({ id: "u1", email: "u1@gmail.com" });

      expect(await 見つかったID("gmail")).toEqual([]);
    });
  });
});
