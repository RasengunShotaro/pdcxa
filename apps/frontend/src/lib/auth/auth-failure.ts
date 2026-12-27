import { OFFLINE_CODE } from "./auth-client";
import type { EmailChangeFailureReason } from "./email-change";
import type { CodeSignInResult, SendCodeResult } from "./sign-in-flow";

export interface AuthFailure {
  readonly status: number;
  readonly code?: string;
}

type ReasonOf<Result> = Extract<
  Result,
  { ok: false; reason: string }
>["reason"];

type FailureKey = `${number}` | `${number} ${string}`;

export const createFailureReader = <Reason extends string>(
  reasons: Readonly<Record<FailureKey, Reason>>,
) => {
  const table = new Map<string, Reason>(Object.entries(reasons));
  return ({ status, code }: AuthFailure): Reason | "offline" | "unknown" => {
    if (code === OFFLINE_CODE) {
      return "offline";
    }
    return (
      table.get(`${status} ${code}`) ?? table.get(`${status}`) ?? "unknown"
    );
  };
};

export const toSendCodeFailure: (
  failure: AuthFailure,
) => ReasonOf<SendCodeResult> = createFailureReader({ "429": "tooMany" });

export const toCodeSignInFailure: (
  failure: AuthFailure,
) => ReasonOf<CodeSignInResult> = createFailureReader({
  "400 INVALID_OTP": "incorrectCode",
});

export const toEmailChangeFailure: (
  failure: AuthFailure,
) => EmailChangeFailureReason = createFailureReader({
  "400 EMAIL_IS_THE_SAME": "sameAsCurrent",
  "400 INVALID_EMAIL": "invalidEmail",
  "400 INVALID_OTP": "incorrectCode",
  "400 OTP_EXPIRED": "expiredCode",
  "403 SESSION_NOT_FRESH": "notFresh",
  "403 TOO_MANY_ATTEMPTS": "tooManyAttempts",
  "409 EMAIL_TAKEN": "taken",
  "429": "rateLimited",
  "502 MAIL_SEND_FAILED": "sendFailed",
});
