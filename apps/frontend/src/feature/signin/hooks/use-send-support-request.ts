"use client";

import { AUTH_MOCKING } from "@/lib/auth/mocking";
import { sendSupportRequest as requestSupport } from "@/schema/api";
import { createSendSupportRequest } from "../support-request";
import type { SendSupportRequest } from "../types/support-request";

const mockSendSupportRequest: SendSupportRequest = async () => ({ ok: true });

const connectedSendSupportRequest: SendSupportRequest =
  createSendSupportRequest((input) => requestSupport(input));

export const useSendSupportRequest = (): {
  sendSupportRequest: SendSupportRequest;
} => ({
  sendSupportRequest: AUTH_MOCKING
    ? mockSendSupportRequest
    : connectedSendSupportRequest,
});
