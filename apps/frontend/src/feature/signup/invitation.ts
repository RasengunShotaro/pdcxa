export type CheckInvitationResult =
  | { ok: true; email: string }
  | { ok: false; reason: "invalidInvitation" | "offline" | "unknown" };

export interface SignupProfile {
  readonly firstName: string;
  readonly lastName: string;
  readonly userName: string;
}

export interface AcceptInvitationInput extends SignupProfile {
  readonly token: string;
}

export type AcceptInvitationFailureReason =
  | "invalidInvitation"
  | "invalidProfile"
  | "alreadyRegistered"
  | "userNameTaken"
  | "offline"
  | "unknown";

export type AcceptInvitationResult =
  | { ok: true }
  | { ok: false; reason: AcceptInvitationFailureReason };

export interface InvitationFlow {
  readonly checkInvitation: (token: string) => Promise<CheckInvitationResult>;
  readonly acceptInvitation: (
    input: AcceptInvitationInput,
  ) => Promise<AcceptInvitationResult>;
}
