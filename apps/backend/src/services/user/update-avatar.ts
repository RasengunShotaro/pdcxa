import { Effect } from "effect";
import { AuthContext } from "#/domain/auth/principal";
import {
  AvatarStorage,
  アイコンの大きさを検査する,
  アイコンの形式を見分ける,
} from "#/domain/storage/avatar";
import { アイコンのURLを作る } from "#/domain/user/avatar-url";
import { UserRepository } from "#/domain/user/repository";

const 使わなくなったアイコンを片付ける = (key: string) =>
  Effect.gen(function* () {
    const storage = yield* AvatarStorage;
    yield* storage.アイコンを削除する(key);
  }).pipe(
    Effect.catchTag("StorageError", (error) =>
      Effect.logError(
        `使わなくなったアイコンを消せない: ${key} ${error.message}`,
      ),
    ),
  );

export const アイコンを更新する = (image: File) =>
  Effect.gen(function* () {
    const repo = yield* UserRepository;
    const storage = yield* AvatarStorage;
    const { userId } = yield* AuthContext;

    yield* Effect.fromResult(アイコンの大きさを検査する(image.size));
    const body = yield* storage.送られた画像を読み取る(image);
    const { extension, contentType } = yield* Effect.fromResult(
      アイコンの形式を見分ける(body),
    );

    const imageKey = `${crypto.randomUUID().replaceAll("-", "")}.${extension}`;
    yield* storage.アイコンを保存する({ key: imageKey, body, contentType });

    const { 前のimageKey } = yield* repo
      .アイコンを差し替える({ userId, imageKey })
      .pipe(
        Effect.tapErrorTag("CurrentUserNotFoundError", () =>
          使わなくなったアイコンを片付ける(imageKey),
        ),
      );
    if (前のimageKey !== null) {
      yield* 使わなくなったアイコンを片付ける(前のimageKey);
    }

    return { imageUrl: アイコンのURLを作る(imageKey) };
  });
