import { describe, expect, it } from "vitest";
import { 編集後の位置を求める } from "./edited-position";

describe("編集後の位置を求める", () => {
  it.each([
    ["後ろに文字を足しても動かない", "ab@ta", "ab@tar", 2, 2],
    ["前に文字を足すとその分だけ後ろへずれる", "ab@ta", "xxab@ta", 2, 4],
    ["前の文字を消すとその分だけ前へずれる", "ab@ta", "b@ta", 2, 1],
    ["その文字自体を消すと行き先が無くなる", "ab@ta", "abta", 2, null],
    ["全部消すと行き先が無くなる", "ab@ta", "", 2, null],
    ["本文が外から空にされていたら行き先が無くなる", "", "@", 0, null],
  ])("%s", (_, before, after, position, expected) => {
    expect(編集後の位置を求める({ before, after, position })).toBe(expected);
  });
});
