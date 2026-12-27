"use client";

import { authClient } from "./auth-client";
import { type EmailChangeResult, startEmailChange } from "./email-change";
import {
  type ConfirmEmailInput,
  createEmailChangeRequests,
  type EmailChangeRequests,
} from "./email-change-requests";
import { AUTH_MOCKING } from "./mocking";

export interface ChangeEmail {
  readonly startChange: (email: string) => Promise<EmailChangeResult>;
  readonly confirmChange: (
    input: ConfirmEmailInput,
  ) => Promise<EmailChangeResult>;
}

interface UseChangeEmailInput {
  readonly currentEmail: string | null;
}

const mockRequests: EmailChangeRequests = {
  sendCode: async () => ({ ok: true }),
  confirmCode: async () => ({ ok: true }),
};

const { sendCode, confirmCode } = AUTH_MOCKING
  ? mockRequests
  : createEmailChangeRequests(authClient);

export const useChangeEmail = ({
  currentEmail,
}: UseChangeEmailInput): ChangeEmail => ({
  startChange: (email) => startEmailChange({ currentEmail, email, sendCode }),
  confirmChange: confirmCode,
});
