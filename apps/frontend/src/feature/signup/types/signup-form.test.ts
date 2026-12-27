import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { signupFormSchema } from "./signup-form";

const aProfile = (overrides: Partial<Record<string, string>> = {}) => ({
  displayName: "山田 花子",
  userName: "hanako",
  ...overrides,
});

const firstMessage = (input: unknown) =>
  v.safeParse(signupFormSchema, input).issues?.[0]?.message;

describe("signupFormSchema", () => {
  it("表示名とIDの前後の空白を取り除く", () => {
    const input = aProfile({
      displayName: " 山田 花子 ",
      userName: " hanako ",
    });

    expect(v.parse(signupFormSchema, input)).toEqual({
      displayName: "山田 花子",
      userName: "hanako",
    });
  });

  it("空白だけの表示名は、入力を求める", () => {
    expect(firstMessage(aProfile({ displayName: "  " }))).toBe(
      "表示名を入力してください",
    );
  });

  it("空のIDは、入力を求める", () => {
    expect(firstMessage(aProfile({ userName: "" }))).toBe(
      "IDを入力してください",
    );
  });

  it.each(["abc", "a".repeat(65), "taro.y", "たろうです"])(
    "規則に合わないID %s は、使える文字と長さを伝える",
    (userName) => {
      expect(firstMessage(aProfile({ userName }))).toBe(
        "IDは半角英数字と「-」「_」を使い、4〜64文字で入力してください",
      );
    },
  );
});
