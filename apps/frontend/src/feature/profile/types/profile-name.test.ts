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

  it.each([
    ["改行", "太\n郎\r\n", "太郎"],
    ["NUL", "太\u0000郎", "太郎"],
    ["そのほかの制御文字", "\u0007太\u007f郎\u0085", "太郎"],
    ["文字の向きを変える文字", "\u202e太\u2066郎\u2069\u200e\u200f", "太郎"],
    ["除いた後に端に残る空白", "\u202a 太郎 \u202c", "太郎"],
  ])("%sは取り除いて受け付ける", (_, displayName, expected) => {
    expect(v.parse(nameFormSchema, { displayName })).toEqual({
      displayName: expected,
    });
  });

  it("取り除いた後の長さで、30文字に収まるかを決める", () => {
    expect(firstMessage(`${"あ".repeat(30)}\u0000\u202e`)).toBeUndefined();
  });

  it("絵文字の合成に使う見えない文字は残す", () => {
    expect(
      v.parse(nameFormSchema, { displayName: "👨\u200d👩\u200d👧" }),
    ).toEqual({ displayName: "👨\u200d👩\u200d👧" });
  });

  it.each([
    "\u200b",
    "\u2060",
    "\u3164",
    "\u2800",
    "\u00ad",
    "\u200d",
    "\ufeff",
    "\ufe0f",
    "\u202e",
    "\u0000",
    "\u200b \u3164\n\u2800",
  ])("見える文字の無い表示名 %j は、入力を求める", (displayName) => {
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
