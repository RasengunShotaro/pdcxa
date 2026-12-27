export type EmailChangeFailureReason =
  | "sameAsCurrent"
  | "taken"
  | "invalidEmail"
  | "sendFailed"
  | "incorrectCode"
  | "expiredCode"
  | "tooManyAttempts"
  | "rateLimited"
  | "notFresh"
  | "reverificationStopped"
  | "offline"
  | "unknown";

export type EmailChangeResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: EmailChangeFailureReason };

interface StartEmailChangeInput {
  readonly currentEmail: string | null;
  readonly email: string;
  readonly sendCode: (email: string) => Promise<EmailChangeResult>;
}

export const startEmailChange = async ({
  currentEmail,
  email,
  sendCode,
}: StartEmailChangeInput): Promise<EmailChangeResult> =>
  currentEmail?.toLowerCase() === email.toLowerCase()
    ? { ok: false, reason: "sameAsCurrent" }
    : sendCode(email);
