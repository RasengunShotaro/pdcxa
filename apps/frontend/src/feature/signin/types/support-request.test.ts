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
  test("メールアドレスとお問い合わせ内容がそろえば通る", () => {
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

  test.each(["", "  \n "])(
    "お問い合わせ内容が空白だけの「%s」なら断る",
    (message) => {
      const result = v.safeParse(
        supportRequestSchema,
        aSupportRequest({ message }),
      );

      expect(result.issues?.[0]?.message).toBe(
        "お問い合わせ内容を入力してください",
      );
    },
  );

  test("お問い合わせ内容は500文字まで通る", () => {
    const result = v.safeParse(
      supportRequestSchema,
      aSupportRequest({ message: "あ".repeat(500) }),
    );

    expect(result.success).toBe(true);
  });

  test("お問い合わせ内容が501文字なら断る", () => {
    const result = v.safeParse(
      supportRequestSchema,
      aSupportRequest({ message: "あ".repeat(501) }),
    );

    expect(result.issues?.[0]?.message).toBe(
      "お問い合わせ内容は500文字以内で入力してください",
    );
  });
});
