import { describe, expect, it } from "vitest";
import {
  toAcceptInvitationFailure,
  toCheckInvitationFailure,
} from "./invitation-failure";

const OFFLINE = { status: 503, code: "OFFLINE" };

describe("toCheckInvitationFailure", () => {
  it.each([
    [{ status: 400, code: "INVITATION_INVALID" }, "invalidInvitation"],
    [OFFLINE, "offline"],
    [{ status: 404 }, "unknown"],
    [{ status: 500 }, "unknown"],
  ])("招待の確認の失敗 %o は %s", (failure, expected) => {
    expect(toCheckInvitationFailure(failure)).toBe(expected);
  });
});

describe("toAcceptInvitationFailure", () => {
  it.each([
    [{ status: 400, code: "INVITATION_INVALID" }, "invalidInvitation"],
    [{ status: 400, code: "INVALID_PROFILE" }, "invalidProfile"],
    [{ status: 409, code: "ALREADY_REGISTERED" }, "alreadyRegistered"],
    [{ status: 409, code: "USER_NAME_TAKEN" }, "userNameTaken"],
    [OFFLINE, "offline"],
    [{ status: 409, code: "SOMETHING_NEW" }, "unknown"],
    [{ status: 500 }, "unknown"],
  ])("登録の失敗 %o は %s", (failure, expected) => {
    expect(toAcceptInvitationFailure(failure)).toBe(expected);
  });
});
