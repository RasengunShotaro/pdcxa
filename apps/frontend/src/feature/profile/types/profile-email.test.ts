import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { emailCodeFormSchema, emailFormSchema } from "./profile-email";

describe("メールアドレスの入力前チェック", () => {
  it("前後の空白を取り除いて受け付ける", () => {
    const result = v.safeParse(emailFormSchema, {
      email: "  new@example.com ",
    });

    expect(result).toMatchObject({
      success: true,
      output: { email: "new@example.com" },
    });
  });

  it.each(["", "new", "new@"])("形式が正しくない「%s」を拒否する", (email) => {
    const result = v.safeParse(emailFormSchema, { email });

    expect(result.success).toBe(false);
  });
});

describe("確認コードの入力前チェック", () => {
  it("6桁の数字を受け付ける", () => {
    const result = v.safeParse(emailCodeFormSchema, { code: "012345" });

    expect(result.success).toBe(true);
  });

  it.each(["", "12345", "12345a"])("「%s」を拒否する", (code) => {
    const result = v.safeParse(emailCodeFormSchema, { code });

    expect(result.success).toBe(false);
  });
});
