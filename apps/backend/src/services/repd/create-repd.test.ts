import { Effect, Layer, Result } from "effect";
import { describe, expect, it } from "vitest";
import { AuthContext } from "#/domain/auth/principal";
import { ClerkClientPort } from "#/domain/clerk/client";
import { ClerkError } from "#/domain/errors";
import { RePdRepository } from "#/domain/repd/repository";
import { UserDirectory } from "#/domain/user/service";
import { テスト用のClerk } from "#/utils/test/clerk";
import { RePDを作成する } from "./create-repd";

const 環境 = () => {
  const 保存された本文: string[] = [];
  const layer = Layer.mergeAll(
    Layer.mock(RePdRepository, {
      作成する: ({ content }) => {
        保存された本文.push(content);
        return Effect.void;
      },
    }),
    Layer.mock(UserDirectory, {
      ユーザー名一覧で取得する: () =>
        Effect.fail(new ClerkError({ message: "接続できない" })),
    }),
    Layer.succeed(AuthContext, { userId: "author" }),
    Layer.succeed(ClerkClientPort, テスト用のClerk()),
  );
  return { layer, 保存された本文 };
};

const 作成を試みる = (params: {
  content: string;
  layer: ReturnType<typeof 環境>["layer"];
}) =>
  Effect.runPromise(
    Effect.result(
      RePDを作成する({ pdId: "pd-1", content: params.content }),
    ).pipe(Effect.provide(params.layer)),
  );

describe("RePDを作成する", () => {
  it("宛先を確かめられないときは RePD を保存せずに失敗させる", async () => {
    const { layer, 保存された本文 } = 環境();

    const result = await 作成を試みる({ content: "@taro どう思う？", layer });

    expect(result).toEqual(
      Result.fail(new ClerkError({ message: "接続できない" })),
    );
    expect(保存された本文).toEqual([]);
  });

  it("メンションが無ければ宛先を確かめられなくても保存する", async () => {
    const { layer, 保存された本文 } = 環境();

    await 作成を試みる({ content: "いいね", layer });

    expect(保存された本文).toEqual(["いいね"]);
  });
});
