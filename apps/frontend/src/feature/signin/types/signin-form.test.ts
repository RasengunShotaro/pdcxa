import * as v from "valibot";
import { describe, expect, test } from "vitest";
import { signinEmailSchema } from "./signin-form";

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
