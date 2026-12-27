import { Effect } from "effect";
import { AvatarStorage } from "#/domain/storage/avatar";

export const アイコンを取得する = (key: string) =>
  Effect.gen(function* () {
    const storage = yield* AvatarStorage;
    return yield* storage.アイコンを取得する(key);
  });
