import { Effect, Layer, Result } from "effect";
import { describe, expect, it } from "vitest";
import { AuthContext } from "#/domain/auth/principal";
import { TooManySearchesError } from "#/domain/errors";
import { MentionSearchLimiter } from "#/domain/mention/search-limiter";
import { type UserDetail, UserDirectory } from "#/domain/user/service";
import { メンション候補を探す } from "./search-candidates";

const 未使用 = () => Effect.die(new Error("このテストでは呼ばれない"));

const aUser = (overrides: Partial<UserDetail>): UserDetail => ({
  id: "user_default",
  displayName: null,
  imageUrl: null,
  userName: "default",
  badges: [],
  ...overrides,
});

const createDirectory = (params: {
  users: UserDetail[];
  閲覧者: string;
  上限に達している?: boolean;
}) => {
  const 検索された文字列: string[] = [];
  const layer = Layer.mergeAll(
    Layer.succeed(UserDirectory, {
      ユーザー名で取得する: 未使用,
      ユーザー名一覧で取得する: 未使用,
      ユーザーID一覧で取得する: 未使用,
      文字列で探す: (query) => {
        検索された文字列.push(query);
        return Effect.succeed(params.users);
      },
    }),
    Layer.succeed(MentionSearchLimiter, {
      候補の検索を1回分使う: (userId) =>
        params.上限に達している
          ? Effect.fail(new TooManySearchesError({ userId }))
          : Effect.void,
    }),
    Layer.succeed(AuthContext, { userId: params.閲覧者 }),
  );
  return { layer, 検索された文字列 };
};

describe("メンション候補を探す", () => {
  it("ログイン中の本人を候補から外す", async () => {
    const { layer } = createDirectory({
      users: [
        aUser({ id: "viewer", userName: "taro" }),
        aUser({ id: "other", userName: "taro2" }),
      ],
      閲覧者: "viewer",
    });

    const result = await Effect.runPromise(
      メンション候補を探す("taro").pipe(Effect.provide(layer)),
    );

    expect(result.map(({ id }) => id)).toEqual(["other"]);
  });

  it("全角の英数字は半角にそろえてから探す", async () => {
    const { layer, 検索された文字列 } = createDirectory({
      users: [],
      閲覧者: "viewer",
    });

    await Effect.runPromise(
      メンション候補を探す("ＴＡＲＯ").pipe(Effect.provide(layer)),
    );

    expect(検索された文字列).toEqual(["TARO"]);
  });

  it("空白なしでつなげた姓名でも、1 回の検索で見つける", async () => {
    const { layer, 検索された文字列 } = createDirectory({
      users: [aUser({ id: "tanaka", displayName: "太郎 田中" })],
      閲覧者: "viewer",
    });

    const result = await Effect.runPromise(
      メンション候補を探す("田中太郎").pipe(Effect.provide(layer)),
    );

    expect(result.map(({ id }) => id)).toEqual(["tanaka"]);
    expect(検索された文字列).toEqual(["田中太郎"]);
  });

  it("検索の上限に達した人にはユーザー情報を取りに行かずに断る", async () => {
    const { layer, 検索された文字列 } = createDirectory({
      users: [aUser({ id: "other", userName: "taro" })],
      閲覧者: "viewer",
      上限に達している: true,
    });

    const result = await Effect.runPromise(
      Effect.result(メンション候補を探す("taro")).pipe(Effect.provide(layer)),
    );

    expect(result).toEqual(
      Result.fail(new TooManySearchesError({ userId: "viewer" })),
    );
    expect(検索された文字列).toEqual([]);
  });

  it("見つからなくても、別の検索語で探し直さない", async () => {
    const { layer, 検索された文字列 } = createDirectory({
      users: [],
      閲覧者: "viewer",
    });

    await Effect.runPromise(
      メンション候補を探す("田中太郎").pipe(Effect.provide(layer)),
    );

    expect(検索された文字列).toEqual(["田中太郎"]);
  });
});
