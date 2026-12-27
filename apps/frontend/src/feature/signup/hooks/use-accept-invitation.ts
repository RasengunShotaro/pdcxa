"use client";

import { AUTH_MOCKING } from "@/lib/auth/mocking";
import type { InvitationFlow } from "../invitation";

const mockInvitationFlow: InvitationFlow = {
  checkInvitation: async () => ({ ok: true, email: "hanako@example.com" }),
  acceptInvitation: async () => ({ ok: true }),
};

const disconnectedInvitationFlow: InvitationFlow = {
  checkInvitation: async () => ({ ok: false, reason: "unknown" }),
  acceptInvitation: async () => ({ ok: false, reason: "unknown" }),
};

export const useAcceptInvitation = (): InvitationFlow =>
  AUTH_MOCKING ? mockInvitationFlow : disconnectedInvitationFlow;
