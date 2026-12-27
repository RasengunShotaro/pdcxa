import { describe, expect, it } from "vitest";
import {
  今日の始まり,
  招待を送ってよいか,
  送信の要求を受けてよいか,
} from "./quota";

describe("送信の要求を受けてよいか", () => {
  it.each([
    [{ 同じ組: 4, 同じ宛先: 4 }, true],
    [{ 同じ組: 5, 同じ宛先: 5 }, false],
    [{ 同じ組: 0, 同じ宛先: 19 }, true],
    [{ 同じ組: 0, 同じ宛先: 20 }, false],
  ])("%o のとき受けてよいかは %s", (counts, expected) => {
    expect(送信の要求を受けてよいか(counts)).toBe(expected);
  });
});

describe("招待を送ってよいか", () => {
  it.each([
    [79, true],
    [80, false],
  ])("今日 %i 通なら招待を送ってよいかは %s", (今日送った数, expected) => {
    expect(招待を送ってよいか({ 今日送った数 })).toBe(expected);
  });
});

describe("今日の始まり", () => {
  it.each([
    ["2027-01-10T00:00:00.000Z", "2027-01-10T00:00:00.000Z"],
    ["2027-01-10T23:59:59.999Z", "2027-01-10T00:00:00.000Z"],
  ])("%s の日は、UTC の %s に始まる", (now, expected) => {
    expect(今日の始まり(new Date(now)).toISOString()).toBe(expected);
  });
});
