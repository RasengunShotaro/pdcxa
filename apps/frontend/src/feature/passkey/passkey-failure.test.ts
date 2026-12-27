import { describe, expect, it } from "vitest";
import { toAddPasskeyFailure, toChangePasskeyFailure } from "./passkey-failure";

const OFFLINE = { status: 503, code: "OFFLINE" };

describe("toAddPasskeyFailure", () => {
  it.each([
    [
      { status: 400, code: "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY" },
      "cancelled",
    ],
    [{ status: 400, code: "ERROR_CEREMONY_ABORTED" }, "cancelled"],
    [
      { status: 400, code: "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED" },
      "alreadyRegistered",
    ],
    [{ status: 403, code: "SESSION_NOT_FRESH" }, "notFresh"],
    [OFFLINE, "offline"],
    [{ status: 400, code: "ERROR_AUTHENTICATOR_GENERAL_ERROR" }, "unknown"],
    [{ status: 400, code: "ERROR_INVALID_RP_ID" }, "unknown"],
    [{ status: 400, code: "FAILED_TO_VERIFY_REGISTRATION" }, "unknown"],
    [{ status: 500, code: "UNKNOWN_ERROR" }, "unknown"],
    [{ status: 500 }, "unknown"],
  ])("パスキーの追加の失敗 %o は %s", (failure, expected) => {
    expect(toAddPasskeyFailure(failure)).toBe(expected);
  });
});

describe("toChangePasskeyFailure", () => {
  it.each([
    [{ status: 403, code: "SESSION_NOT_FRESH" }, "notFresh"],
    [OFFLINE, "offline"],
    [{ status: 404, code: "PASSKEY_NOT_FOUND" }, "unknown"],
    [{ status: 500 }, "unknown"],
  ])("パスキーの名前の変更と削除の失敗 %o は %s", (failure, expected) => {
    expect(toChangePasskeyFailure(failure)).toBe(expected);
  });
});
