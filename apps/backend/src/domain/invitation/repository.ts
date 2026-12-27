import { Context, type Effect } from "effect";
import type { DatabaseError } from "../errors";
import type { Invitation } from "./invitation";

export class InvitationRepository extends Context.Service<
  InvitationRepository,
  {
    readonly 登録済みのアドレスか: (
      email: string,
    ) => Effect.Effect<boolean, DatabaseError>;
    readonly 前の招待を無効にして保存する: (params: {
      readonly email: string;
      readonly token: string;
      readonly invitedBy: string;
      readonly expiresAt: Date;
      readonly now: Date;
    }) => Effect.Effect<void, DatabaseError>;
    readonly トークンで招待を探す: (
      token: string,
    ) => Effect.Effect<Invitation | null, DatabaseError>;
    readonly 招待を使用済みにする: (params: {
      readonly id: string;
      readonly email: string;
      readonly now: Date;
    }) => Effect.Effect<void, DatabaseError>;
  }
>()("InvitationRepository") {}
