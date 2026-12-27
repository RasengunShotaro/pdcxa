import { describe, expect, it } from "vitest";
import { 変換中のキー操作か } from "./composing-key";

describe("変換中のキー操作か", () => {
  it.each([
    ["変換中の操作", { isComposing: true, keyCode: 13 }, true],
    [
      "Safari で変換を確定する Enter",
      { isComposing: false, keyCode: 229 },
      true,
    ],
    ["ふだんの Enter", { isComposing: false, keyCode: 13 }, false],
  ])("%s を見分ける", (_, event, expected) => {
    expect(変換中のキー操作か(event)).toBe(expected);
  });
});
