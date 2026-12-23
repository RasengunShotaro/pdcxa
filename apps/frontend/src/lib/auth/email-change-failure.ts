export type EmailChangeFailureReason =
  | "sameAsCurrent"
  | "taken"
  | "invalidEmail"
  | "notAllowed"
  | "incorrectCode"
  | "expiredCode"
  | "tooManyAttempts"
  | "rateLimited"
  | "tooManyUnverified"
  | "offline"
  | "cancelled"
  | "unknown";

const REASON_BY_CLERK_CODE = new Map<string, EmailChangeFailureReason>([
  ["form_identifier_exists", "taken"],
  ["email_address_exists", "taken"],
  ["form_param_format_invalid", "invalidEmail"],
  ["not_allowed_access", "notAllowed"],
  ["form_email_address_blocked", "notAllowed"],
  ["immutable_attribute_modification_not_allowed", "notAllowed"],
  ["form_code_incorrect", "incorrectCode"],
  ["verification_expired", "expiredCode"],
  ["verification_failed", "tooManyAttempts"],
  ["too_many_requests", "rateLimited"],
  ["too_many_unverified_identifications", "tooManyUnverified"],
]);

export const clerkCodesToEmailChangeFailureReason = (
  codes: readonly string[],
): EmailChangeFailureReason =>
  codes
    .map((code) => REASON_BY_CLERK_CODE.get(code))
    .find((reason) => reason !== undefined) ?? "unknown";

export const isNetworkFailure = (error: unknown): boolean =>
  error instanceof Error && error.message.includes("Network error at");
