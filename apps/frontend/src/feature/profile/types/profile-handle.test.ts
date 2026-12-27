import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { createHandleFormSchema } from "./profile-handle";

const check = (input: { handle: string; currentHandle?: string }) =>
  v.safeParse(createHandleFormSchema(input.currentHandle ?? "pdcxa"), {
    handle: input.handle,
  });

describe("ID フォームの入力前チェック", () => {
  it.each(["pd_cxa1", "pd-1", "12345", "abcd", "a".repeat(64)])(
    "規則に合う「%s」を受け付ける",
    (handle) => {
      expect(check({ handle }).success).toBe(true);
    },
  );

  it("前後の空白は取り除いて受け付ける", () => {
    expect(check({ handle: "  taro  " })).toMatchObject({
      success: true,
      output: { handle: "taro" },
    });
  });

  it.each(["abc", "a".repeat(65), "pd cxa", "pd.cxa", "山田太郎", "pd@cxa"])(
    "規則に合わない「%s」は、使える文字と長さを伝えて拒否する",
    (handle) => {
      expect(check({ handle }).issues?.[0].message).toBe(
        "IDは半角英数字と「-」「_」を使い、4〜64文字で入力してください",
      );
    },
  );

  it("空のIDは、入力を求めて拒否する", () => {
    expect(check({ handle: "" }).issues?.[0].message).toBe(
      "IDを入力してください",
    );
  });

  it("規則に合わない今のIDは、変えていなければ受け付ける", () => {
    expect(check({ handle: "a.b", currentHandle: "a.b" }).success).toBe(true);
  });
});
