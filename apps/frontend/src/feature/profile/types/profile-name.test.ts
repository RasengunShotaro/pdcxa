import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { nameFormSchema } from "./profile-name";

const firstMessage = (displayName: string) =>
  v.safeParse(nameFormSchema, { displayName }).issues?.[0]?.message;

describe("表示名フォームのバリデーション", () => {
  it("姓と名の間の空白を残して受け付ける", () => {
    const result = v.parse(nameFormSchema, { displayName: " 山田 太郎 " });

    expect(result).toEqual({ displayName: "山田 太郎" });
  });

  it.each(["", "  "])("空の表示名「%s」は、入力を求める", (displayName) => {
    expect(firstMessage(displayName)).toBe("表示名を入力してください");
  });

  it("ちょうど30文字は受け付ける", () => {
    expect(firstMessage("a".repeat(30))).toBeUndefined();
  });

  it("31文字以上は、上限を伝えて断る", () => {
    expect(firstMessage("a".repeat(31))).toBe(
      "表示名は30文字以内で入力してください",
    );
  });
});
