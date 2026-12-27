export type PasskeySignInResult = { ok: true } | { ok: false };

export type SendCodeResult =
  | { ok: true }
  | { ok: false; reason: "tooMany" | "offline" | "unknown" };

export type CodeSignInResult =
  | { ok: true }
  | {
      ok: false;
      reason: "incorrectCode" | "tooManyAttempts" | "offline" | "unknown";
    };

export interface CodeSignInInput {
  readonly email: string;
  readonly code: string;
}

export interface SignInFlow {
  readonly signInWithPasskey: () => Promise<PasskeySignInResult>;
  readonly sendCode: (email: string) => Promise<SendCodeResult>;
  readonly signInWithCode: (
    input: CodeSignInInput,
  ) => Promise<CodeSignInResult>;
}
