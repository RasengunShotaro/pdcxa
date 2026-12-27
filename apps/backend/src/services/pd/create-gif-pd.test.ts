import { Effect, Layer } from "effect";
import { describe, expect, it } from "vitest";
import { AuthContext } from "#/domain/auth/principal";
import { ClerkClientPort } from "#/domain/clerk/client";
import { ClerkError } from "#/domain/errors";
import { PdRepository } from "#/domain/pd/repository";
import { R2Storage } from "#/domain/storage/r2";
import { StorageService } from "#/domain/storage/service";
import { UserDirectory } from "#/domain/user/service";
import { テスト用のClerk } from "#/utils/test/clerk";
import { テスト用の画像の保存先 } from "#/utils/test/r2";
import { GIFを含むPDを作成する } from "./create-gif-pd";

const 環境 = () => {
  const 保存されたもの: string[] = [];
  const layer = Layer.mergeAll(
    Layer.mock(PdRepository, {
      作成する: () => {
        保存されたもの.push("PD");
        return Effect.die(new Error("このテストでは保存まで進まない"));
      },
    }),
    Layer.mock(StorageService, {
      GIF画像をアップロードする: () => {
        保存されたもの.push("画像");
        return Effect.succeed("image.gif");
      },
    }),
    Layer.mock(UserDirectory, {
      ユーザー名一覧で取得する: () =>
        Effect.fail(new ClerkError({ message: "接続できない" })),
    }),
    Layer.succeed(R2Storage, テスト用の画像の保存先()),
    Layer.succeed(AuthContext, { userId: "author" }),
    Layer.succeed(ClerkClientPort, テスト用のClerk()),
  );
  return { layer, 保存されたもの };
};

describe("GIFを含むPDを作成する", () => {
  it("宛先を確かめられないときは画像も PD も保存しない", async () => {
    const { layer, 保存されたもの } = 環境();

    await Effect.runPromise(
      Effect.result(
        GIFを含むPDを作成する({
          content: "@taro 今日暇？",
          image: new File(["x"], "a.gif", { type: "image/gif" }),
        }),
      ).pipe(Effect.provide(layer)),
    );

    expect(保存されたもの).toEqual([]);
  });
});
