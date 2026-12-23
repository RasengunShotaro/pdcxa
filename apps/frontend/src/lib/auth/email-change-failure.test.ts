import { describe, expect, it } from "vitest";
import {
  clerkCodesToEmailChangeFailureReason,
  isNetworkFailure,
} from "./email-change-failure";

describe("メールアドレス変更の失敗理由の判定", () => {
  it.each([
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
  ])("失敗コード %s を %s として扱う", (code, expected) => {
    const reason = clerkCodesToEmailChangeFailureReason([code]);

    expect(reason).toBe(expected);
  });

  it("未知のコードだけのときは原因不明として扱う", () => {
    const reason = clerkCodesToEmailChangeFailureReason(["unexpected"]);

    expect(reason).toBe("unknown");
  });

  it("未知のコードが混ざっていても特定できる理由を優先する", () => {
    const reason = clerkCodesToEmailChangeFailureReason([
      "unexpected",
      "form_code_incorrect",
    ]);

    expect(reason).toBe("incorrectCode");
  });
});

describe("通信の失敗かどうかの判定", () => {
  it("認証サーバーに届かなかった失敗を、通信の失敗とみなす", () => {
    const error = new Error(
      'ClerkJS: Network error at "https://example.clerk.accounts.dev/v1/me" - TypeError: Failed to fetch. Please try again.',
    );

    const result = isNetworkFailure(error);

    expect(result).toBe(true);
  });

  it("それ以外の失敗は、通信の失敗とみなさない", () => {
    const result = isNetworkFailure(new Error("ユーザーが見つかりません"));

    expect(result).toBe(false);
  });
});
