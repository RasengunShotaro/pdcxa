import { asc } from "drizzle-orm";
import { Effect, Layer, Result } from "effect";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { users } from "#/db/schema";
import { CurrentUserNotFoundError, UserNameTakenError } from "#/domain/errors";
import { UserRepository } from "#/domain/user/repository";
import type { DbClient as DrizzleDb } from "#/lib/db";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
} from "#/utils/test/setup-db";
import { DbClient } from "./client";
import { UserRepositoryLive } from "./user-repo";

type 登録する利用者 = Partial<typeof users.$inferInsert> & { id: string };

const aUser = (overrides: 登録する利用者) => ({
  email: `${overrides.id}@example.com`,
  name: "花子 高橋",
  userName: overrides.id,
  ...overrides,
});

describe("UserRepositoryLive", () => {
  const ctx: { db?: DrizzleDb } = {};

  const テストDB = () => {
    if (!ctx.db) {
      throw new Error("テストDBが起動していない");
    }
    return ctx.db;
  };

  const 登録する = (...registered: 登録する利用者[]) =>
    テストDB().insert(users).values(registered.map(aUser));

  const 登録されている人 = () =>
    テストDB().select().from(users).orderBy(asc(users.id));

  const 実行する = <A, E>(
    use: (repo: UserRepository["Service"]) => Effect.Effect<A, E>,
  ) =>
    Effect.runPromise(
      UserRepository.pipe(
        Effect.flatMap(use),
        Effect.provide(
          UserRepositoryLive.pipe(
            Layer.provide(Layer.succeed(DbClient, テストDB())),
          ),
        ),
      ),
    );

  beforeAll(async () => {
    ctx.db = await テストDBを起動する();
  });

  beforeEach(async () => {
    await テストDBをリセットする(テストDB());
  });

  afterAll(async () => {
    await テストDBを削除する();
  });

  describe("利用者を取得する", () => {
    it("指定した本人の情報を返す", async () => {
      await 登録する(
        {
          id: "u1",
          email: "taro@example.com",
          name: "太郎 田中",
          userName: "taro",
          image: "0f3c.jpg",
        },
        { id: "u2" },
      );

      expect(await 実行する((repo) => repo.利用者を取得する("u1"))).toEqual({
        id: "u1",
        displayName: "太郎 田中",
        imageKey: "0f3c.jpg",
        userName: "taro",
        email: "taro@example.com",
      });
    });

    it("登録されていなければ、本人が見つからないものとして失敗する", async () => {
      expect(
        await 実行する((repo) => Effect.result(repo.利用者を取得する("ghost"))),
      ).toEqual(Result.fail(new CurrentUserNotFoundError({ userId: "ghost" })));
    });
  });

  describe("プロフィールを変更する", () => {
    it("表示名だけを変えると、ほかの情報とほかの人は変わらない", async () => {
      await 登録する(
        { id: "u1", name: "太郎", userName: "taro", badges: ["originator"] },
        { id: "u2", name: "花子" },
      );

      await 実行する((repo) =>
        repo.プロフィールを変更する({
          userId: "u1",
          変更: { displayName: "次郎" },
        }),
      );

      expect(await 登録されている人()).toMatchObject([
        { id: "u1", name: "次郎", userName: "taro", badges: ["originator"] },
        { id: "u2", name: "花子" },
      ]);
    });

    it("変えた後の本人の情報を返す", async () => {
      await 登録する({ id: "u1", name: "太郎", userName: "taro" });

      expect(
        await 実行する((repo) =>
          repo.プロフィールを変更する({
            userId: "u1",
            変更: { userName: "jiro" },
          }),
        ),
      ).toEqual({
        id: "u1",
        displayName: "太郎",
        imageKey: null,
        userName: "jiro",
        email: "u1@example.com",
      });
    });

    it("自分のユーザー名の大文字と小文字だけを変えられる", async () => {
      await 登録する({ id: "u1", userName: "taro" });

      const changed = await 実行する((repo) =>
        repo.プロフィールを変更する({
          userId: "u1",
          変更: { userName: "Taro" },
        }),
      );

      expect(changed.userName).toBe("Taro");
    });

    it("他人のユーザー名は、大文字と小文字が違っても使えない", async () => {
      await 登録する(
        { id: "u1", userName: "hanako" },
        { id: "u2", userName: "taro" },
      );

      expect(
        await 実行する((repo) =>
          Effect.result(
            repo.プロフィールを変更する({
              userId: "u1",
              変更: { userName: "TARO" },
            }),
          ),
        ),
      ).toEqual(Result.fail(new UserNameTakenError({ userName: "TARO" })));
    });

    it("登録されていなければ、本人が見つからないものとして失敗する", async () => {
      expect(
        await 実行する((repo) =>
          Effect.result(
            repo.プロフィールを変更する({
              userId: "ghost",
              変更: { displayName: "次郎" },
            }),
          ),
        ),
      ).toEqual(Result.fail(new CurrentUserNotFoundError({ userId: "ghost" })));
    });
  });

  describe("アイコンを差し替える", () => {
    it("本人のアイコンだけを差し替え、前のアイコンを返す", async () => {
      await 登録する(
        { id: "u1", image: "old.jpg" },
        { id: "u2", image: "other.jpg" },
      );

      const result = await 実行する((repo) =>
        repo.アイコンを差し替える({ userId: "u1", imageKey: "new.jpg" }),
      );

      expect(result).toEqual({ 前のimageKey: "old.jpg" });
      expect(await 登録されている人()).toMatchObject([
        { id: "u1", image: "new.jpg" },
        { id: "u2", image: "other.jpg" },
      ]);
    });

    it("初めてのアイコンなら、前のアイコンは無い", async () => {
      await 登録する({ id: "u1" });

      expect(
        await 実行する((repo) =>
          repo.アイコンを差し替える({ userId: "u1", imageKey: "new.jpg" }),
        ),
      ).toEqual({ 前のimageKey: null });
    });

    it("同時に差し替えても、使われなくなったアイコンを漏れなく 1 回ずつ返す", async () => {
      await 登録する({ id: "u1", image: "first.jpg" });
      const 新しいアイコン = ["a.jpg", "b.jpg", "c.jpg", "d.jpg", "e.jpg"];

      const results = await Promise.all(
        新しいアイコン.map((imageKey) =>
          実行する((repo) =>
            repo.アイコンを差し替える({ userId: "u1", imageKey }),
          ),
        ),
      );

      const [残った人] = await 登録されている人();
      expect(
        [
          ...results.map(({ 前のimageKey }) => 前のimageKey),
          残った人?.image,
        ].toSorted(),
      ).toEqual(["a.jpg", "b.jpg", "c.jpg", "d.jpg", "e.jpg", "first.jpg"]);
    });

    it("登録されていなければ、本人が見つからないものとして失敗する", async () => {
      expect(
        await 実行する((repo) =>
          Effect.result(
            repo.アイコンを差し替える({
              userId: "ghost",
              imageKey: "new.jpg",
            }),
          ),
        ),
      ).toEqual(Result.fail(new CurrentUserNotFoundError({ userId: "ghost" })));
    });
  });
});
