import { describe, expect, it } from "vitest";
import {
  toCodeSignInFailure,
  toEmailChangeFailure,
  toSendCodeFailure,
} from "./auth-failure";

const OFFLINE = { status: 503, code: "OFFLINE" };

describe("toSendCodeFailure", () => {
  it.each([
    [{ status: 429, code: "TOO_MANY_MAIL_REQUESTS" }, "tooMany"],
    [{ status: 429 }, "tooMany"],
    [OFFLINE, "offline"],
    [{ status: 503 }, "unknown"],
    [{ status: 400, code: "INVALID_EMAIL" }, "unknown"],
    [{ status: 500 }, "unknown"],
  ])("コードの要求の失敗 %o は %s", (failure, expected) => {
    expect(toSendCodeFailure(failure)).toBe(expected);
  });
});

describe("toCodeSignInFailure", () => {
  it.each([
    [{ status: 400, code: "INVALID_OTP" }, "incorrectCode"],
    [OFFLINE, "offline"],
    [{ status: 400, code: "SOMETHING_NEW" }, "unknown"],
    [{ status: 500, code: "INVALID_OTP" }, "unknown"],
    [{ status: 500 }, "unknown"],
  ])("コードでのログインの失敗 %o は %s", (failure, expected) => {
    expect(toCodeSignInFailure(failure)).toBe(expected);
  });
});

describe("toEmailChangeFailure", () => {
  it.each([
    [{ status: 409, code: "EMAIL_TAKEN" }, "taken"],
    [{ status: 400, code: "EMAIL_IS_THE_SAME" }, "sameAsCurrent"],
    [{ status: 400, code: "INVALID_EMAIL" }, "invalidEmail"],
    [{ status: 429, code: "TOO_MANY_MAIL_REQUESTS" }, "rateLimited"],
    [{ status: 429 }, "rateLimited"],
    [{ status: 502, code: "MAIL_SEND_FAILED" }, "sendFailed"],
    [{ status: 400, code: "INVALID_OTP" }, "incorrectCode"],
    [{ status: 400, code: "OTP_EXPIRED" }, "expiredCode"],
    [{ status: 403, code: "TOO_MANY_ATTEMPTS" }, "tooManyAttempts"],
    [{ status: 403, code: "SESSION_NOT_FRESH" }, "notFresh"],
    [OFFLINE, "offline"],
    [{ status: 502 }, "unknown"],
    [{ status: 403, code: "SOMETHING_NEW" }, "unknown"],
    [{ status: 401, code: "UNAUTHORIZED" }, "unknown"],
  ])("メールアドレス変更の失敗 %o は %s", (failure, expected) => {
    expect(toEmailChangeFailure(failure)).toBe(expected);
  });
});
