"use client";

import { useUser as useClerkUser, useReverification } from "@clerk/nextjs";
import {
  isClerkAPIResponseError,
  isReverificationCancelledError,
} from "@clerk/nextjs/errors";
import {
  type ConfirmEmailChangeResult,
  confirmEmailChange,
  type EmailAccount,
  type EmailAddressEntry,
  type StartEmailChangeResult,
  startEmailChange,
} from "./email-change";
import {
  clerkCodesToEmailChangeFailureReason,
  type EmailChangeFailureReason,
  isNetworkFailure,
} from "./email-change-failure";
import { AUTH_MOCKING } from "./mocking";

export interface ConfirmEmailInput {
  readonly email: string;
  readonly code: string;
}

export interface ChangeEmail {
  readonly startChange: (email: string) => Promise<StartEmailChangeResult>;
  readonly confirmChange: (
    input: ConfirmEmailInput,
  ) => Promise<ConfirmEmailChangeResult>;
}

type ClerkUser = NonNullable<ReturnType<typeof useClerkUser>["user"]>;
type ClerkEmailAddress = ClerkUser["emailAddresses"][number];

const toFailureReason = (error: unknown): EmailChangeFailureReason => {
  if (isReverificationCancelledError(error)) {
    return "cancelled";
  }
  if (isNetworkFailure(error)) {
    return "offline";
  }
  return isClerkAPIResponseError(error)
    ? clerkCodesToEmailChangeFailureReason(error.errors.map((e) => e.code))
    : "unknown";
};

const useMockChangeEmail = (): ChangeEmail => ({
  startChange: async () => ({ ok: true, step: "codeSent" }),
  confirmChange: async () => ({
    ok: true,
    step: "changed",
    previousEmail: "removed",
  }),
});

const useClerkChangeEmail = (): ChangeEmail => {
  const { user } = useClerkUser();

  const requireUser = (): ClerkUser => {
    if (!user) {
      throw new Error("ユーザーが見つかりません");
    }
    return user;
  };

  const addAddress = useReverification((email: string) =>
    requireUser().createEmailAddress({ email }),
  );
  const setPrimaryAddress = useReverification((id: string) =>
    requireUser().update({ primaryEmailAddressId: id }),
  );
  const removeAddress = useReverification((address: ClerkEmailAddress) =>
    address.destroy(),
  );

  const toEntry = (address: ClerkEmailAddress): EmailAddressEntry => ({
    id: address.id,
    emailAddress: address.emailAddress,
    isVerified: address.verification.status === "verified",
    sendCode: async () => {
      await address.prepareVerification({ strategy: "email_code" });
    },
    verifyCode: async (code) => {
      const attempted = await address.attemptVerification({ code });
      return attempted.verification.status === "verified";
    },
    remove: async () => {
      await removeAddress(address);
    },
  });

  const account: EmailAccount = {
    load: async () => {
      const latest = await requireUser().reload();
      return {
        primaryId: latest.primaryEmailAddressId,
        addresses: latest.emailAddresses.map(toEntry),
      };
    },
    add: async (email) => toEntry(await addAddress(email)),
    setPrimary: async (id) => {
      const updated = await setPrimaryAddress(id);
      return updated.primaryEmailAddressId;
    },
    isOnline: () => navigator.onLine,
  };

  return {
    startChange: async (email) => {
      try {
        return await startEmailChange({ account, email });
      } catch (error) {
        return { ok: false, reason: toFailureReason(error) };
      }
    },
    confirmChange: async ({ email, code }) => {
      try {
        return await confirmEmailChange({ account, email, code });
      } catch (error) {
        return { ok: false, reason: toFailureReason(error) };
      }
    },
  };
};

export const useChangeEmail: () => ChangeEmail = AUTH_MOCKING
  ? useMockChangeEmail
  : useClerkChangeEmail;
