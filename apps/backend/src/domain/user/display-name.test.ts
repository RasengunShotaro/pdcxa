import { describe, expect, it } from "vitest";
import { 表示名にまとめる } from "./display-name";

describe("表示名にまとめる", () => {
  it("分かれて登録された名前を、今の並びのまま空白でつなぐ", () => {
    const result = 表示名にまとめる({ firstName: "太郎", lastName: "田中" });

    expect(result).toBe("太郎 田中");
  });

  it.each([
    { firstName: "太郎", lastName: null },
    { firstName: null, lastName: "太郎" },
    { firstName: " 太郎 ", lastName: "  " },
  ])(
    "片方しか無いときは、余分な空白を付けない（$firstName / $lastName）",
    (names) => {
      expect(表示名にまとめる(names)).toBe("太郎");
    },
  );

  it("どちらも無いときは、表示名が無いものとして扱う", () => {
    const result = 表示名にまとめる({ firstName: null, lastName: "" });

    expect(result).toBeNull();
  });
});
