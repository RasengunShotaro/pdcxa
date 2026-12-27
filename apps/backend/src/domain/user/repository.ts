import { Context, type Effect } from "effect";
import type {
  CurrentUserNotFoundError,
  DatabaseError,
  UserNameTakenError,
} from "../errors";
import type { Profile } from "./profile";

export type 登録された利用者 = {
  readonly id: string;
  readonly displayName: string;
  readonly imageKey: string | null;
  readonly userName: string | null;
  readonly email: string;
};

export type プロフィールの変更 = Partial<Profile>;

export class UserRepository extends Context.Service<
  UserRepository,
  {
    readonly 利用者を取得する: (
      userId: string,
    ) => Effect.Effect<
      登録された利用者,
      DatabaseError | CurrentUserNotFoundError
    >;
    readonly プロフィールを変更する: (params: {
      readonly userId: string;
      readonly 変更: プロフィールの変更;
    }) => Effect.Effect<
      登録された利用者,
      DatabaseError | CurrentUserNotFoundError | UserNameTakenError
    >;
    readonly アイコンを差し替える: (params: {
      readonly userId: string;
      readonly imageKey: string;
    }) => Effect.Effect<
      { readonly 前のimageKey: string | null },
      DatabaseError | CurrentUserNotFoundError
    >;
  }
>()("UserRepository") {}
