"use client";

import { type EmailChangeResult, startEmailChange } from "./email-change";
import { AUTH_MOCKING } from "./mocking";

export interface ConfirmEmailInput {
  readonly email: string;
  readonly code: string;
}

export interface ChangeEmail {
  readonly startChange: (email: string) => Promise<EmailChangeResult>;
  readonly confirmChange: (
    input: ConfirmEmailInput,
  ) => Promise<EmailChangeResult>;
}

interface EmailChangeRequests {
  readonly sendCode: (email: string) => Promise<EmailChangeResult>;
  readonly confirmCode: (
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

const disconnectedRequests: EmailChangeRequests = {
  sendCode: async () => ({ ok: false, reason: "unknown" }),
  confirmCode: async () => ({ ok: false, reason: "unknown" }),
};

export const useChangeEmail = ({
  currentEmail,
}: UseChangeEmailInput): ChangeEmail => {
  const { sendCode, confirmCode } = AUTH_MOCKING
    ? mockRequests
    : disconnectedRequests;

  return {
    startChange: (email) => startEmailChange({ currentEmail, email, sendCode }),
    confirmChange: confirmCode,
  };
};
