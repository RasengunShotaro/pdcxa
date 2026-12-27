import type { CheckInvitationResult } from "./invitation";

export type SignupProblem =
  | { status: "linkIncomplete" }
  | { status: "invalidInvitation" }
  | { status: "alreadyRegistered" }
  | { status: "checkFailed"; reason: "offline" | "unknown" };

export type SignupState =
  | { status: "notChecked" }
  | { status: "checking" }
  | { status: "ready"; email: string }
  | SignupProblem;

export const 招待を確かめた結果から画面を決める = (
  result: CheckInvitationResult,
): SignupState => {
  if (result.ok) {
    return { status: "ready", email: result.email };
  }
  if (result.reason === "invalidInvitation") {
    return { status: "invalidInvitation" };
  }
  return { status: "checkFailed", reason: result.reason };
};
