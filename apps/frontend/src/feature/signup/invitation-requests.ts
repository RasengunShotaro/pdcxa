import * as v from "valibot";
import type { AuthApi } from "@/lib/auth/auth-client";
import type { InvitationFlow } from "./invitation";
import {
  toAcceptInvitationFailure,
  toCheckInvitationFailure,
} from "./invitation-failure";

const checkedInvitationSchema = v.object({ email: v.string() });

export const createInvitationFlow = (client: AuthApi): InvitationFlow => ({
  checkInvitation: async (token) => {
    const { data, error } = await client.$fetch("/invitation/check", {
      method: "POST",
      body: { token },
    });
    if (error) {
      return { ok: false, reason: toCheckInvitationFailure(error) };
    }
    const invitation = v.safeParse(checkedInvitationSchema, data);
    return invitation.success
      ? { ok: true, email: invitation.output.email }
      : { ok: false, reason: "unknown" };
  },
  acceptInvitation: async ({ token, displayName, userName }) => {
    const { error } = await client.$fetch("/invitation/accept", {
      method: "POST",
      body: { token, displayName, userName },
    });
    return error
      ? { ok: false, reason: toAcceptInvitationFailure(error) }
      : { ok: true };
  },
});
