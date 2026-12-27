"use client";

import { AUTH_MOCKING } from "@/lib/auth/mocking";
import type { SendSupportRequest } from "../types/support-request";

const mockSendSupportRequest: SendSupportRequest = async () => ({ ok: true });

const disconnectedSendSupportRequest: SendSupportRequest = async () => ({
  ok: false,
  reason: "unknown",
});

export const useSendSupportRequest = (): {
  sendSupportRequest: SendSupportRequest;
} => ({
  sendSupportRequest: AUTH_MOCKING
    ? mockSendSupportRequest
    : disconnectedSendSupportRequest,
});
