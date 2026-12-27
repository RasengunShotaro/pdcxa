import type { AuthApi } from "./auth-client";
import { toEmailChangeFailure } from "./auth-failure";
import type { EmailChangeResult } from "./email-change";

export interface ConfirmEmailInput {
  readonly email: string;
  readonly code: string;
}

export interface EmailChangeRequests {
  readonly sendCode: (email: string) => Promise<EmailChangeResult>;
  readonly confirmCode: (
    input: ConfirmEmailInput,
  ) => Promise<EmailChangeResult>;
}

export const createEmailChangeRequests = (
  client: AuthApi,
): EmailChangeRequests => ({
  sendCode: async (newEmail) => {
    const { error } = await client.emailOtp.requestEmailChange({ newEmail });
    return error
      ? { ok: false, reason: toEmailChangeFailure(error) }
      : { ok: true };
  },
  confirmCode: async ({ email, code }) => {
    const { error } = await client.emailOtp.changeEmail({
      newEmail: email,
      otp: code,
    });
    return error
      ? { ok: false, reason: toEmailChangeFailure(error) }
      : { ok: true };
  },
});
