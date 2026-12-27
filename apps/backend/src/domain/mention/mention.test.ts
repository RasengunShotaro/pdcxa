import { describe, expect, it } from "vitest";
import {
  本文からメンションのIDを取り出す,
  本文のメンションを置き換える,
} from "./mention";

describe("本文からメンションのIDを取り出す", () => {
  it.each([
    ["@id_test 今日暇？", ["id_test"]],
    ["ねえ@taroさん", ["taro"]],
    ["@Taro @taro", ["taro"]],
    ["@taro @hana-ko", ["taro", "hana-ko"]],
    ["foo@example.com", []],
    ["https://example.com/@taro を見て", []],
    ["HTTPS://example.com/?u=@taro を見て", []],
    ["example.com/@taro", []],
    ["@@taro", []],
    ["＠taro", []],
    ["@ だけ", []],
  ])("%s から取り出す", (content, expected) => {
    expect(本文からメンションのIDを取り出す(content)).toEqual(expected);
  });
});

describe("本文のメンションを置き換える", () => {
  it("置き換え先がある ID だけを置き換える", () => {
    const result = 本文のメンションを置き換える({
      content: "@Taro と @ghost と https://x.com/@taro",
      置き換え先: (handle) => (handle === "taro" ? "taro_new" : undefined),
    });

    expect(result).toBe("@taro_new と @ghost と https://x.com/@taro");
  });
});
