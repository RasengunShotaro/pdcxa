import { describe, expect, it } from "vitest";
import { 窓口の通知を送ってよいか } from "./request";

describe("窓口の通知を送ってよいか", () => {
  it.each([
    [{ 同じ宛先: 2, 今日の窓口: 19, 今日送った数: 79 }, true],
    [{ 同じ宛先: 3, 今日の窓口: 3, 今日送った数: 3 }, false],
    [{ 同じ宛先: 0, 今日の窓口: 20, 今日送った数: 20 }, false],
    [{ 同じ宛先: 0, 今日の窓口: 0, 今日送った数: 80 }, false],
  ])("%o のとき送ってよいかは %s", (counts, expected) => {
    expect(窓口の通知を送ってよいか(counts)).toBe(expected);
  });
});
