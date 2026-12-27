import { Effect, Layer, Logger, Result } from "effect";
import { describe, expect, it } from "vitest";
import { AuthContext } from "#/domain/auth/principal";
import {
  CurrentUserNotFoundError,
  DatabaseError,
  InvalidAvatarError,
  StorageError,
} from "#/domain/errors";
import { AvatarStorage } from "#/domain/storage/avatar";
import { R2Storage } from "#/domain/storage/r2";
import { UserRepository } from "#/domain/user/repository";
import { テスト用の画像の保存先 } from "#/utils/test/r2";
import { アイコンを更新する } from "./update-avatar";

const PNGの先頭 = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

const aPng = () => new File([PNGの先頭], "me.png", { type: "image/png" });

const 環境 = ({
  差し替えの結果 = Effect.succeed({ 前のimageKey: "old.png" }),
  削除の結果 = Effect.void,
}: {
  差し替えの結果?: Effect.Effect<
    { 前のimageKey: string | null },
    DatabaseError | CurrentUserNotFoundError
  >;
  削除の結果?: Effect.Effect<void, StorageError>;
} = {}) => {
  const 起きたこと: { 操作: string; key: string; userId?: string }[] = [];
  const ログ: string[] = [];
  const layer = Layer.mergeAll(
    Layer.mock(AvatarStorage, {
      送られた画像を読み取る: (image) =>
        Effect.promise(async () => new Uint8Array(await image.arrayBuffer())),
      アイコンを保存する: ({ key }) => {
        起きたこと.push({ 操作: "保存", key });
        return Effect.void;
      },
      アイコンを削除する: (key) => {
        起きたこと.push({ 操作: "削除", key });
        return 削除の結果;
      },
    }),
    Layer.mock(UserRepository, {
      アイコンを差し替える: ({ userId, imageKey }) => {
        起きたこと.push({ 操作: "差し替え", key: imageKey, userId });
        return 差し替えの結果;
      },
    }),
    Layer.succeed(R2Storage, テスト用の画像の保存先()),
    Layer.succeed(AuthContext, { userId: "me" }),
    Logger.layer([
      Logger.make(({ message }) => {
        ログ.push(String(message));
      }),
    ]),
  );
  const 更新する = (image: File) =>
    Effect.runPromise(
      Effect.result(アイコンを更新する(image)).pipe(Effect.provide(layer)),
    );
  return { 更新する, 起きたこと, ログ };
};

describe("アイコンを更新する", () => {
  it("新しい画像を保存し、本人のアイコンを差し替えてから、古い画像を消す", async () => {
    const { 更新する, 起きたこと } = 環境();

    await 更新する(aPng());

    const 新しい鍵 = expect.stringMatching(/^[0-9a-f]{32}\.png$/);
    expect(起きたこと).toEqual([
      { 操作: "保存", key: 新しい鍵 },
      { 操作: "差し替え", key: 新しい鍵, userId: "me" },
      { 操作: "削除", key: "old.png" },
    ]);
  });

  it("更新するたびに、違う名前で保存する", async () => {
    const { 更新する, 起きたこと } = 環境();

    await 更新する(aPng());
    await 更新する(aPng());

    const 保存した鍵 = 起きたこと
      .filter(({ 操作 }) => 操作 === "保存")
      .map(({ key }) => key);
    expect(new Set(保存した鍵).size).toBe(2);
  });

  it("古い画像が無ければ、何も消さない", async () => {
    const { 更新する, 起きたこと } = 環境({
      差し替えの結果: Effect.succeed({ 前のimageKey: null }),
    });

    await 更新する(aPng());

    expect(起きたこと.map(({ 操作 }) => 操作)).toEqual(["保存", "差し替え"]);
  });

  it("差し替えに失敗したら、どの画像も消さずに失敗を伝える", async () => {
    const error = new DatabaseError({ message: "接続できない" });
    const { 更新する, 起きたこと } = 環境({
      差し替えの結果: Effect.fail(error),
    });

    const result = await 更新する(aPng());

    expect(result).toEqual(Result.fail(error));
    expect(起きたこと.map(({ 操作 }) => 操作)).toEqual(["保存", "差し替え"]);
  });

  it("本人が登録されていなければ、保存した画像を片付けて失敗を伝える", async () => {
    const error = new CurrentUserNotFoundError({ userId: "me" });
    const { 更新する, 起きたこと } = 環境({
      差し替えの結果: Effect.fail(error),
    });

    const result = await 更新する(aPng());

    expect(result).toEqual(Result.fail(error));
    expect(起きたこと).toEqual([
      expect.objectContaining({ 操作: "保存" }),
      expect.objectContaining({ 操作: "差し替え" }),
      { 操作: "削除", key: 起きたこと[0]?.key },
    ]);
  });

  it("古い画像を消せなくても更新は成功し、消せなかったことをログに残す", async () => {
    const { 更新する, ログ } = 環境({
      削除の結果: Effect.fail(new StorageError({ message: "R2 が応答しない" })),
    });

    const result = await 更新する(aPng());

    expect(Result.getOrThrow(result).imageUrl).toMatch(
      /^\/api\/avatar\/[0-9a-f]{32}\.png$/,
    );
    expect(ログ).toEqual([expect.stringContaining("R2 が応答しない")]);
  });

  it.each([
    [
      "200KB を超える画像",
      new File([PNGの先頭, new Uint8Array(204800)], "big.png", {
        type: "image/png",
      }),
      "too-large",
    ],
    [
      "画像だと申告された別の中身",
      new File(["<script>"], "me.png", { type: "image/png" }),
      "unsupported-format",
    ],
  ] as const)("%sは、保存せずに断る", async (_, image, reason) => {
    const { 更新する, 起きたこと } = 環境();

    const result = await 更新する(image);

    expect(result).toEqual(Result.fail(new InvalidAvatarError({ reason })));
    expect(起きたこと).toEqual([]);
  });
});
