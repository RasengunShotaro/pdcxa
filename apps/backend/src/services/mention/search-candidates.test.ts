import { createClerkClient } from "@clerk/backend";
import { Effect, Layer } from "effect";
import { describe, expect, it } from "vitest";
import { AuthContext } from "#/domain/auth/principal";
import { ClerkClientPort } from "#/domain/clerk/client";
import { type UserDetail, UserDirectory } from "#/domain/user/service";
import { メンション候補を探す } from "./search-candidates";

const 未使用 = () => Effect.die(new Error("このテストでは呼ばれない"));

const aUser = (overrides: Partial<UserDetail>): UserDetail => ({
  id: "user_default",
  firstName: null,
  lastName: null,
  imageUrl: "https://img.clerk.com/example.png",
  userName: "default",
  badges: [],
  ...overrides,
});

const createDirectory = (params: { users: UserDetail[]; 閲覧者: string }) => {
  const 検索された文字列: string[] = [];
  const layer = Layer.mergeAll(
    Layer.succeed(UserDirectory, {
      ユーザー名で取得する: 未使用,
      ユーザーID一覧で取得する: 未使用,
      文字列で探す: (query) => {
        検索された文字列.push(query);
        return Effect.succeed(params.users);
      },
    }),
    Layer.succeed(AuthContext, { userId: params.閲覧者 }),
    Layer.succeed(
      ClerkClientPort,
      createClerkClient({ secretKey: "sk_test_dummy" }),
    ),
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
});
