import * as v from "valibot";
import { describe, expect, test } from "vitest";
import { supportRequestSchema } from "./support-request";

const aSupportRequest = (
  overrides: Partial<{ email: string; message: string }> = {},
) => ({
  email: "user@example.com",
  message: "機種変更をしました",
  ...overrides,
});

describe("supportRequestSchema", () => {
  test("メールアドレスとひとことがそろえば通る", () => {
    const result = v.safeParse(supportRequestSchema, aSupportRequest());

    expect(result.success).toBe(true);
  });

  test("メールアドレスの形式が不正なら理由を添えて断る", () => {
    const result = v.safeParse(
      supportRequestSchema,
      aSupportRequest({ email: "user@" }),
    );

    expect(result.issues?.[0]?.message).toBe(
      "メールアドレスの形式が正しくありません",
    );
  });

  test.each(["", "  \n "])("ひとことが空白だけの「%s」なら断る", (message) => {
    const result = v.safeParse(
      supportRequestSchema,
      aSupportRequest({ message }),
    );

    expect(result.issues?.[0]?.message).toBe("ひとことを入力してください");
  });

  test("ひとことは500文字まで通る", () => {
    const result = v.safeParse(
      supportRequestSchema,
      aSupportRequest({ message: "あ".repeat(500) }),
    );

    expect(result.success).toBe(true);
  });

  test("ひとことが501文字なら断る", () => {
    const result = v.safeParse(
      supportRequestSchema,
      aSupportRequest({ message: "あ".repeat(501) }),
    );

    expect(result.issues?.[0]?.message).toBe(
      "ひとことは500文字以内で入力してください",
    );
  });
});
