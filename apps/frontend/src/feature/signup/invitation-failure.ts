import { type AuthFailure, createFailureReader } from "@/lib/auth/auth-failure";
import type {
  AcceptInvitationFailureReason,
  CheckInvitationResult,
} from "./invitation";

type CheckInvitationFailureReason = Extract<
  CheckInvitationResult,
  { ok: false }
>["reason"];

export const toCheckInvitationFailure: (
  failure: AuthFailure,
) => CheckInvitationFailureReason = createFailureReader({
  "400 INVITATION_INVALID": "invalidInvitation",
});

export const toAcceptInvitationFailure: (
  failure: AuthFailure,
) => AcceptInvitationFailureReason = createFailureReader({
  "400 INVALID_PROFILE": "invalidProfile",
  "400 INVITATION_INVALID": "invalidInvitation",
  "409 ALREADY_REGISTERED": "alreadyRegistered",
  "409 USER_NAME_TAKEN": "userNameTaken",
});
