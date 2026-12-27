import { Context, type Effect, Result } from "effect";
import { InvalidAvatarError, type StorageError } from "../errors";
import type { R2Storage } from "./r2";
import type { StoredImage } from "./service";

export type アイコンの形式 = {
  readonly extension: "jpg" | "png" | "webp";
  readonly contentType: "image/jpeg" | "image/png" | "image/webp";
};

const アイコンの最大の大きさ = 200 * 1024;
const アイコンの鍵の形 = /^[0-9a-f]{32}\.(jpg|png|webp)$/;

const 形式ごとの目印: readonly {
  readonly 形式: アイコンの形式;
  readonly 目印: readonly {
    readonly 位置: number;
    readonly 並び: readonly number[];
  }[];
}[] = [
  {
    形式: { extension: "jpg", contentType: "image/jpeg" },
    目印: [{ 位置: 0, 並び: [0xff, 0xd8, 0xff] }],
  },
  {
    形式: { extension: "png", contentType: "image/png" },
    目印: [{ 位置: 0, 並び: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] }],
  },
  {
    形式: { extension: "webp", contentType: "image/webp" },
    目印: [
      { 位置: 0, 並び: [0x52, 0x49, 0x46, 0x46] },
      { 位置: 8, 並び: [0x57, 0x45, 0x42, 0x50] },
    ],
  },
];

export const アイコンの置き場所を決める = (key: string): string | null =>
  アイコンの鍵の形.test(key) ? `avatars/${key}` : null;

export const アイコンの大きさを検査する = (
  size: number,
): Result.Result<number, InvalidAvatarError> =>
  size <= アイコンの最大の大きさ
    ? Result.succeed(size)
    : Result.fail(new InvalidAvatarError({ reason: "too-large" }));

export const アイコンの形式を見分ける = (
  bytes: Uint8Array,
): Result.Result<アイコンの形式, InvalidAvatarError> => {
  const 見つかった形式 = 形式ごとの目印.find(({ 目印 }) =>
    目印.every(({ 位置, 並び }) =>
      並び.every((byte, index) => bytes[位置 + index] === byte),
    ),
  );
  return 見つかった形式
    ? Result.succeed(見つかった形式.形式)
    : Result.fail(new InvalidAvatarError({ reason: "unsupported-format" }));
};

export class AvatarStorage extends Context.Service<
  AvatarStorage,
  {
    readonly 送られた画像を読み取る: (
      image: File,
    ) => Effect.Effect<Uint8Array, StorageError>;
    readonly アイコンを保存する: (params: {
      readonly key: string;
      readonly body: Uint8Array;
      readonly contentType: アイコンの形式["contentType"];
    }) => Effect.Effect<void, StorageError, R2Storage>;
    readonly アイコンを取得する: (
      key: string,
    ) => Effect.Effect<StoredImage | null, StorageError, R2Storage>;
    readonly アイコンを削除する: (
      key: string,
    ) => Effect.Effect<void, StorageError, R2Storage>;
  }
>()("AvatarStorage") {}
