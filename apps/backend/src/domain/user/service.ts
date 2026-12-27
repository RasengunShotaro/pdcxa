import { Context, type Effect } from "effect";
import type { DatabaseError, UserNotFoundError } from "../errors";

export type UserDetail = {
  readonly id: string;
  readonly displayName: string | null;
  readonly imageUrl: string | null;
  readonly userName: string | null;
  readonly badges: string[];
};

export class UserDirectory extends Context.Service<
  UserDirectory,
  {
    readonly ユーザー名で取得する: (
      userName: string,
    ) => Effect.Effect<UserDetail, DatabaseError | UserNotFoundError>;
    readonly ユーザー名一覧で取得する: (
      userNames: readonly string[],
    ) => Effect.Effect<UserDetail[], DatabaseError>;
    readonly ユーザーID一覧で取得する: (
      userIds: readonly string[],
    ) => Effect.Effect<UserDetail[], DatabaseError>;
    readonly 文字列で探す: (
      query: string,
    ) => Effect.Effect<UserDetail[], DatabaseError>;
  }
>()("UserDirectory") {}
