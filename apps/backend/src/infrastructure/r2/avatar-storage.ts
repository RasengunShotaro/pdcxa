import { Effect, Layer } from "effect";
import { StorageError } from "#/domain/errors";
import {
  AvatarStorage,
  アイコンの置き場所を決める,
} from "#/domain/storage/avatar";
import { R2Storage } from "#/domain/storage/r2";
import { toStorageError } from "../error-mapping";

export const AvatarStorageLive = Layer.succeed(AvatarStorage, {
  送られた画像を読み取る: (image) =>
    Effect.tryPromise({
      try: () => image.arrayBuffer(),
      catch: toStorageError,
    }).pipe(Effect.map((buffer) => new Uint8Array(buffer))),

  アイコンを保存する: ({ key, body, contentType }) =>
    Effect.gen(function* () {
      const R2 = yield* R2Storage;
      const 置き場所 = アイコンの置き場所を決める(key);
      if (置き場所 === null) {
        return yield* Effect.fail(
          new StorageError({ message: "アイコンの鍵の形が正しくない" }),
        );
      }
      yield* Effect.tryPromise({
        try: () => R2.put(置き場所, body, { httpMetadata: { contentType } }),
        catch: toStorageError,
      });
    }),

  アイコンを取得する: (key) =>
    Effect.gen(function* () {
      const R2 = yield* R2Storage;
      const 置き場所 = アイコンの置き場所を決める(key);
      if (置き場所 === null) {
        return null;
      }
      const object = yield* Effect.tryPromise({
        try: () => R2.get(置き場所),
        catch: toStorageError,
      });
      return object === null
        ? null
        : {
            body: object.body,
            contentType:
              object.httpMetadata?.contentType ?? "application/octet-stream",
          };
    }),

  アイコンを削除する: (key) =>
    Effect.gen(function* () {
      const R2 = yield* R2Storage;
      const 置き場所 = アイコンの置き場所を決める(key);
      if (置き場所 === null) {
        return;
      }
      yield* Effect.tryPromise({
        try: () => R2.delete(置き場所),
        catch: toStorageError,
      });
    }),
});
