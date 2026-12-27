import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { emailFormSchema } from "./profile-email";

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
