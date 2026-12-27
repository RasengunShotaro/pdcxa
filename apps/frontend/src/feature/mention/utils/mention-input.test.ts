import { describe, expect, it } from "vitest";
import {
  メンションを差し込む,
  入力中のメンションを見つける,
} from "./mention-input";

const カーソル位置で分ける = (marked: string) => ({
  text: marked.replace("|", ""),
  caret: marked.indexOf("|"),
});

describe("入力中のメンションを見つける", () => {
  it.each([
    ["@|", { start: 0, query: "" }],
    ["ねえ@ta|", { start: 2, query: "ta" }],
    ["＠田中|", { start: 0, query: "田中" }],
    ["@ta|ro", { start: 0, query: "ta" }],
    ["@taro @ha|", { start: 6, query: "ha" }],
    ["1行目\n@ta|", { start: 4, query: "ta" }],
  ])("%s は入力中と見なす", (marked, expected) => {
    expect(入力中のメンションを見つける(カーソル位置で分ける(marked))).toEqual(
      expected,
    );
  });

  it.each([
    "|@ta",
    "@ta |",
    "@ta\n|",
    "foo@ex|",
    "@@ta|",
    "https://x.com/@ta|",
    "https://x.com/?u=@ta|",
    "HTTPS://x.com/?u=@ta|",
  ])("%s は入力中と見なさない", (marked) => {
    expect(
      入力中のメンションを見つける(カーソル位置で分ける(marked)),
    ).toBeNull();
  });

  it("@ の後が30字までなら入力中と見なす", () => {
    const text = `@${"a".repeat(30)}`;

    expect(入力中のメンションを見つける({ text, caret: 31 })).toEqual({
      start: 0,
      query: "a".repeat(30),
    });
  });

  it("@ の後が31字になったら入力中と見なさない", () => {
    const text = `@${"a".repeat(31)}`;

    expect(入力中のメンションを見つける({ text, caret: 32 })).toBeNull();
  });
});

describe("メンションを差し込む", () => {
  it.each([
    ["@ta|", 0, "@taro |"],
    ["＠ta|", 0, "@taro |"],
    ["@ta|ro 元気？", 0, "@taro |元気？"],
    ["ねえ@田|さん", 2, "ねえ@taro |さん"],
    ["@ta|\n次の行", 0, "@taro |\n次の行"],
  ])("%s で選ぶと、ID と空白が入り続きを書ける", (marked, start, expected) => {
    const result = メンションを差し込む({
      ...カーソル位置で分ける(marked),
      start,
      userName: "taro",
    });

    expect(result).toEqual(カーソル位置で分ける(expected));
  });
});
