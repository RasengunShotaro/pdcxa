import * as v from "valibot";
import { describe, expect, test } from "vitest";
import { signinCodeSchema, signinEmailSchema } from "./signin-form";

describe("signinEmailSchema", () => {
  test("正しいメールアドレスは通る", () => {
    const result = v.safeParse(signinEmailSchema, {
      email: "user@example.com",
    });

    expect(result.success).toBe(true);
  });

  test("メールアドレスの形式が不正なら理由を添えて断る", () => {
    const result = v.safeParse(signinEmailSchema, { email: "not-an-email" });

    expect(result.issues?.[0]?.message).toBe(
      "メールアドレスの形式が正しくありません",
    );
  });
});

describe("signinCodeSchema", () => {
  test("6桁の数字は通る", () => {
    const result = v.safeParse(signinCodeSchema, { code: "012345" });

    expect(result.success).toBe(true);
  });

  test.each(["", "12345", "1234567", "12345a"])(
    "6桁の数字でない「%s」は理由を添えて断る",
    (code) => {
      const result = v.safeParse(signinCodeSchema, { code });

      expect(result.issues?.[0]?.message).toBe(
        "確認コードは6桁の数字で入力してください",
      );
    },
  );
});
