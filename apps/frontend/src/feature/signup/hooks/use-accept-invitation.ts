"use client";

import { authClient } from "@/lib/auth/auth-client";
import { AUTH_MOCKING } from "@/lib/auth/mocking";
import type { InvitationFlow } from "../invitation";
import { createInvitationFlow } from "../invitation-requests";

const mockInvitationFlow: InvitationFlow = {
  checkInvitation: async () => ({ ok: true, email: "hanako@example.com" }),
  acceptInvitation: async () => ({ ok: true }),
};

const invitationFlow = AUTH_MOCKING
  ? mockInvitationFlow
  : createInvitationFlow(authClient);

export const useAcceptInvitation = (): InvitationFlow => invitationFlow;
