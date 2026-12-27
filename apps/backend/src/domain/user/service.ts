import { Context, type Effect } from "effect";
import type { ClerkClientPort } from "../clerk/client";
import type { ClerkError, UserNotFoundError } from "../errors";

export type UserDetail = {
  readonly id: string;
  readonly firstName: string | null;
  readonly lastName: string | null;
  readonly imageUrl: string;
  readonly userName: string | null;
  readonly badges: string[];
};

export class UserDirectory extends Context.Service<
  UserDirectory,
  {
    readonly ユーザー名で取得する: (
      userName: string,
    ) => Effect.Effect<
      UserDetail,
      ClerkError | UserNotFoundError,
      ClerkClientPort
    >;
    readonly ユーザー名一覧で取得する: (
      userNames: readonly string[],
    ) => Effect.Effect<UserDetail[], ClerkError, ClerkClientPort>;
    readonly ユーザーID一覧で取得する: (
      userIds: readonly string[],
    ) => Effect.Effect<UserDetail[], ClerkError, ClerkClientPort>;
    readonly 文字列で探す: (
      query: string,
    ) => Effect.Effect<UserDetail[], ClerkError, ClerkClientPort>;
  }
>()("UserDirectory") {}
