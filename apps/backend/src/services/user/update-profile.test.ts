import { Effect, Layer, Result } from "effect";
import { describe, expect, it } from "vitest";
import { AuthContext } from "#/domain/auth/principal";
import { InvalidProfileError } from "#/domain/errors";
import {
  UserRepository,
  type プロフィールの変更,
} from "#/domain/user/repository";
import { プロフィールを更新する } from "./update-profile";

const 環境 = () => {
  const 変更されたもの: { userId: string; 変更: プロフィールの変更 }[] = [];
  const layer = Layer.mergeAll(
    Layer.mock(UserRepository, {
      プロフィールを変更する: (params) => {
        変更されたもの.push(params);
        return Effect.succeed({
          id: params.userId,
          displayName: "太郎",
          imageKey: "0f3c.jpg",
          userName: "taro",
          email: "taro@example.com",
        });
      },
    }),
    Layer.succeed(AuthContext, { userId: "me" }),
  );
  const 更新する = (変更: プロフィールの変更) =>
    Effect.runPromise(
      Effect.result(プロフィールを更新する(変更)).pipe(Effect.provide(layer)),
    );
  return { 更新する, 変更されたもの };
};

describe("プロフィールを更新する", () => {
  it("表示名だけの変更は、空白を除いて本人の表示名だけを変える", async () => {
    const { 更新する, 変更されたもの } = 環境();

    await 更新する({ displayName: " 太郎 " });

    expect(変更されたもの).toEqual([
      { userId: "me", 変更: { displayName: "太郎" } },
    ]);
  });

  it("ユーザー名だけの変更は、本人のユーザー名だけを変える", async () => {
    const { 更新する, 変更されたもの } = 環境();

    await 更新する({ userName: "taro" });

    expect(変更されたもの).toEqual([
      { userId: "me", 変更: { userName: "taro" } },
    ]);
  });

  it("変えた後の自分の情報を、アイコンの URL を付けて返す", async () => {
    const { 更新する } = 環境();

    expect(await 更新する({ displayName: "太郎" })).toEqual(
      Result.succeed({
        id: "me",
        displayName: "太郎",
        imageUrl: "/api/avatar/0f3c.jpg",
        userName: "taro",
        email: "taro@example.com",
      }),
    );
  });

  it("片方でも規則に合わなければ、どちらも変えない", async () => {
    const { 更新する, 変更されたもの } = 環境();

    const result = await 更新する({ displayName: "太郎", userName: "a" });

    expect(result).toEqual(
      Result.fail(new InvalidProfileError({ field: "userName" })),
    );
    expect(変更されたもの).toEqual([]);
  });
});
