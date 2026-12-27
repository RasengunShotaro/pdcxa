import { describe, expect, it } from "vitest";
import { IDの規則に合うか確かめる } from "./user-name-rules";

describe("IDの規則に合うか確かめる", () => {
  it("入力する前は、文字も長さもまだ判断しない", () => {
    expect(IDの規則に合うか確かめる("")).toEqual({
      characters: "waiting",
      length: "waiting",
    });
  });

  it("4文字に届くまでは、長さを間違いとして扱わない", () => {
    expect(IDの規則に合うか確かめる("abc")).toEqual({
      characters: "met",
      length: "waiting",
    });
  });

  it.each(["taro", "Taro_01-x", "a".repeat(64)])(
    "使える文字だけで4〜64文字の %s は規則に合う",
    (userName) => {
      expect(IDの規則に合うか確かめる(userName)).toEqual({
        characters: "met",
        length: "met",
      });
    },
  );

  it.each(["taro.y", "たろうです", "taro y"])(
    "使えない文字を含む %s は、文字が規則に合わない",
    (userName) => {
      expect(IDの規則に合うか確かめる(userName).characters).toBe("broken");
    },
  );

  it("64文字を超えると、長さが規則に合わない", () => {
    expect(IDの規則に合うか確かめる("a".repeat(65))).toEqual({
      characters: "met",
      length: "broken",
    });
  });
});
