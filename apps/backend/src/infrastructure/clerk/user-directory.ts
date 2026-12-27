import type { User } from "@clerk/backend";
import { Array as Arr, Effect, Layer } from "effect";
import { ClerkClientPort } from "#/domain/clerk/client";
import { UserNotFoundError } from "#/domain/errors";
import { 表示名にまとめる } from "#/domain/user/display-name";
import { type UserDetail, UserDirectory } from "#/domain/user/service";
import { toClerkError } from "../error-mapping";
import { 公開メタデータからバッジを取り出す } from "./user-badges";

const toUserDetail = (user: User): UserDetail => ({
  id: user.id,
  displayName: 表示名にまとめる(user),
  imageUrl: user.imageUrl,
  userName: user.username,
  badges: 公開メタデータからバッジを取り出す(user.publicMetadata),
});

const 一度に指定できる件数 = 100;

const 分けて取得する = ({
  keys,
  条件にする,
}: {
  readonly keys: readonly string[];
  readonly 条件にする: (
    chunk: string[],
  ) => { userId: string[] } | { username: string[] };
}) =>
  Effect.gen(function* () {
    const clerk = yield* ClerkClientPort;
    const pages = yield* Effect.forEach(
      Arr.chunksOf(keys, 一度に指定できる件数),
      (chunk) =>
        Effect.tryPromise({
          try: () =>
            clerk.users.getUserList({
              ...条件にする([...chunk]),
              limit: chunk.length,
            }),
          catch: toClerkError,
        }),
      { concurrency: 3 },
    );
    return pages.flatMap((page) => page.data.map(toUserDetail));
  });

export const UserDirectoryLive = Layer.succeed(UserDirectory, {
  ユーザー名で取得する: (userName) =>
    Effect.gen(function* () {
      const clerk = yield* ClerkClientPort;
      const list = yield* Effect.tryPromise({
        try: () => clerk.users.getUserList({ username: [userName] }),
        catch: toClerkError,
      });

      const raw = list.data[0];
      if (!raw) {
        return yield* Effect.fail(new UserNotFoundError({ userName }));
      }

      return toUserDetail(raw);
    }),

  ユーザー名一覧で取得する: (userNames) =>
    分けて取得する({
      keys: userNames,
      条件にする: (username) => ({ username }),
    }),

  ユーザーID一覧で取得する: (userIds) =>
    分けて取得する({ keys: userIds, 条件にする: (userId) => ({ userId }) }),

  文字列で探す: (query) =>
    Effect.gen(function* () {
      const clerk = yield* ClerkClientPort;
      const list = yield* Effect.tryPromise({
        try: () => clerk.users.getUserList({ query, limit: 100 }),
        catch: toClerkError,
      });

      return list.data.map(toUserDetail);
    }),
});
