import { getApiErrorStatus } from "@/lib/api-error";
import type {
  SendSupportRequest,
  SendSupportRequestResult,
  SupportRequestSchema,
} from "./types/support-request";

type FailureReason = Extract<SendSupportRequestResult, { ok: false }>["reason"];

const TOO_MANY_STATUS = 429;

const toFailureReason = (error: unknown): FailureReason => {
  const status = getApiErrorStatus(error);
  if (status === null) {
    return "offline";
  }
  return status === TOO_MANY_STATUS ? "tooMany" : "unknown";
};

export const createSendSupportRequest =
  (
    send: (input: SupportRequestSchema) => Promise<unknown>,
  ): SendSupportRequest =>
  async (input) => {
    try {
      await send(input);
      return { ok: true };
    } catch (error) {
      return { ok: false, reason: toFailureReason(error) };
    }
  };
