import { type AuthFailure, createFailureReader } from "@/lib/auth/auth-failure";
import type { AddPasskeyResult } from "./add-passkey";
import type { ChangePasskeyResult } from "./passkey-requests";

type AddPasskeyFailureReason = Extract<
  AddPasskeyResult,
  { ok: false }
>["reason"];

type ChangePasskeyFailureReason = Extract<
  ChangePasskeyResult,
  { ok: false }
>["reason"];

export const toAddPasskeyFailure: (
  failure: AuthFailure,
) => AddPasskeyFailureReason = createFailureReader({
  // 利用者の取り消し（NotAllowedError）を、ライブラリはこの名前で返す
  "400 ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY": "cancelled",
  "400 ERROR_CEREMONY_ABORTED": "cancelled",
  "400 ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED": "alreadyRegistered",
  "403 SESSION_NOT_FRESH": "notFresh",
});

export const toChangePasskeyFailure: (
  failure: AuthFailure,
) => ChangePasskeyFailureReason = createFailureReader({
  "403 SESSION_NOT_FRESH": "notFresh",
});
