import { Effect, Layer } from "effect";
import { describe, expect, it } from "vitest";
import { ClerkClientPort } from "#/domain/clerk/client";
import { type UserDetail, UserDirectory } from "#/domain/user/service";
import { テスト用のClerk } from "#/utils/test/clerk";
import { 本文のメンション先を決める } from "./resolve-mentions";

const 未使用 = () => Effect.die(new Error("このテストでは呼ばれない"));

const aUser = (overrides: Partial<UserDetail> = {}): UserDetail => ({
  id: "user_default",
  firstName: "太郎",
  lastName: "田中",
  imageUrl: "",
  userName: "default",
  badges: [],
  ...overrides,
});

const 宛先を決める = ({
  content,
  users,
}: {
  content: string;
  users: UserDetail[] | "呼ばれない";
}) =>
  Effect.runPromise(
    本文のメンション先を決める(content).pipe(
      Effect.provide(
        Layer.mock(UserDirectory, {
          ユーザー名一覧で取得する: () =>
            users === "呼ばれない" ? 未使用() : Effect.succeed(users),
        }),
      ),
      Effect.provideService(ClerkClientPort, テスト用のClerk()),
    ),
  );

describe("本文のメンション先を決める", () => {
  it("メンションが無ければユーザーを取得せずに宛先なしとする", async () => {
    const result = await 宛先を決める({
      content: "今日暇？",
      users: "呼ばれない",
    });

    expect(result).toEqual([]);
  });

  it("実在する人だけを宛先にする", async () => {
    const result = await 宛先を決める({
      content: "@taro @ghost",
      users: [aUser({ id: "user_taro", userName: "taro" })],
    });

    expect(result).toEqual([{ handle: "taro", userId: "user_taro" }]);
  });

  it("登録名に大文字があっても小文字の本文から宛先を見つける", async () => {
    const result = await 宛先を決める({
      content: "@taro",
      users: [aUser({ id: "user_taro", userName: "Taro" })],
    });

    expect(result).toEqual([{ handle: "taro", userId: "user_taro" }]);
  });
});
