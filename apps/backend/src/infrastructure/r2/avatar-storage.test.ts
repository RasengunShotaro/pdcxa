import { Effect, Result } from "effect";
import { describe, expect, it } from "vitest";
import { StorageError } from "#/domain/errors";
import { AvatarStorage } from "#/domain/storage/avatar";
import { R2Storage } from "#/domain/storage/r2";
import { 中身のある画像の保存先 } from "#/utils/test/r2";
import { AvatarStorageLive } from "./avatar-storage";

const アイコンの鍵 = "0123456789abcdef0123456789abcdef.png";
const 投稿画像の鍵 = "user_2abc-1766800000000.jpeg";

const 実行する = <A, E>({
  R2,
  use,
}: {
  R2: R2Bucket;
  use: (storage: AvatarStorage["Service"]) => Effect.Effect<A, E, R2Storage>;
}) =>
  Effect.runPromise(
    AvatarStorage.pipe(
      Effect.flatMap(use),
      Effect.provide(AvatarStorageLive),
      Effect.provideService(R2Storage, R2),
    ),
  );

describe("AvatarStorageLive", () => {
  it("アイコン専用の場所に、画像の種類を付けて保存する", async () => {
    const { R2, 中身 } = 中身のある画像の保存先();

    await 実行する({
      R2,
      use: (storage) =>
        storage.アイコンを保存する({
          key: アイコンの鍵,
          body: new TextEncoder().encode("icon"),
          contentType: "image/png",
        }),
    });

    expect([...中身]).toEqual([
      [
        "avatars/0123456789abcdef0123456789abcdef.png",
        { body: "icon", contentType: "image/png" },
      ],
    ]);
  });

  it("アイコンの形をしていない鍵では保存しない", async () => {
    const { R2, 中身 } = 中身のある画像の保存先();

    const result = await 実行する({
      R2,
      use: (storage) =>
        Effect.result(
          storage.アイコンを保存する({
            key: 投稿画像の鍵,
            body: new TextEncoder().encode("icon"),
            contentType: "image/jpeg",
          }),
        ),
    });

    expect(Result.isFailure(result)).toBe(true);
    expect([...中身]).toEqual([]);
  });

  it("投稿画像の鍵を渡されても、投稿画像を消さない", async () => {
    const { R2, 中身 } = 中身のある画像の保存先({
      [投稿画像の鍵]: { body: "post", contentType: "image/jpeg" },
    });

    await 実行する({
      R2,
      use: (storage) => storage.アイコンを削除する(投稿画像の鍵),
    });

    expect([...中身.keys()]).toEqual(["user_2abc-1766800000000.jpeg"]);
  });

  it("指定したアイコンだけを消す", async () => {
    const { R2, 中身 } = 中身のある画像の保存先({
      [`avatars/${アイコンの鍵}`]: { body: "a", contentType: "image/png" },
      "avatars/other": { body: "b", contentType: "image/png" },
    });

    await 実行する({
      R2,
      use: (storage) => storage.アイコンを削除する(アイコンの鍵),
    });

    expect([...中身.keys()]).toEqual(["avatars/other"]);
  });

  it("保存先につながらないときは、保存先の失敗として伝える", async () => {
    const { R2 } = 中身のある画像の保存先();

    const result = await 実行する({
      R2: { ...R2, get: () => Promise.reject(new Error("つながらない")) },
      use: (storage) => Effect.result(storage.アイコンを取得する(アイコンの鍵)),
    });

    expect(result).toEqual(
      Result.fail(new StorageError({ message: "つながらない" })),
    );
  });
});
