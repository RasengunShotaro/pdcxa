import { describe, expect, it } from "vitest";
import {
  候補の初期状態,
  type 候補の状態,
  候補の状態を進める,
  候補を開くか,
} from "./mention-popup-state";

const aState = (overrides: Partial<候補の状態> = {}): 候補の状態 => ({
  activeIndex: 0,
  dismissedStarts: [],
  noMatchQuery: null,
  ...overrides,
});

describe("候補の状態を進める", () => {
  it.each([
    ["次へ進む", 0, 1, 1],
    ["末尾の次は先頭に回る", 2, 1, 0],
    ["先頭の前は末尾に回る", 0, -1, 2],
  ] as const)("3人の候補で%s", (_, activeIndex, direction, expected) => {
    const next = 候補の状態を進める(aState({ activeIndex }), {
      type: "move",
      direction,
      count: 3,
    });

    expect(next.activeIndex).toBe(expected);
  });

  it("候補が無いときは選択を動かさない", () => {
    const next = 候補の状態を進める(aState(), {
      type: "move",
      direction: 1,
      count: 0,
    });

    expect(next.activeIndex).toBe(0);
  });

  it("文字が変わったら先頭を選び直す", () => {
    const next = 候補の状態を進める(aState({ activeIndex: 2 }), {
      type: "queryChanged",
    });

    expect(next.activeIndex).toBe(0);
  });

  it("メンションの入力が終わったら選択と一致なしの記録を忘れる", () => {
    const next = 候補の状態を進める(
      aState({ activeIndex: 2, noMatchQuery: "xx" }),
      { type: "mentionEnded" },
    );

    expect(next).toEqual(候補の初期状態);
  });

  it("カーソルが離れても、閉じた @ を覚えておく", () => {
    const next = 候補の状態を進める(aState({ dismissedStarts: [0] }), {
      type: "mentionEnded",
    });

    expect(next.dismissedStarts).toEqual([0]);
  });

  it("閉じた @ の前に文字を足しても、同じ @ を覚えておく", () => {
    const next = 候補の状態を進める(aState({ dismissedStarts: [0] }), {
      type: "textEdited",
      before: "@ta",
      after: "ねえ@ta",
    });

    expect(next.dismissedStarts).toEqual([2]);
  });

  it("閉じた @ を消したら忘れる", () => {
    const next = 候補の状態を進める(aState({ dismissedStarts: [0] }), {
      type: "textEdited",
      before: "@",
      after: "",
    });

    expect(next.dismissedStarts).toEqual([]);
  });
});

describe("候補を開くか", () => {
  it("メンションを入力していなければ開かない", () => {
    expect(候補を開くか({ mention: null, state: aState() })).toBe(false);
  });

  it.each([
    ["閉じた @ では開かない", 0, false],
    ["別の @ では開く", 5, true],
  ])("一度閉じた後、%s", (_, start, expected) => {
    const state = 候補の状態を進める(aState(), { type: "dismissed", start: 0 });

    expect(候補を開くか({ mention: { start, query: "ta" }, state })).toBe(
      expected,
    );
  });

  it.each([
    ["xx", true],
    ["xxy", false],
    ["x", true],
    ["xy", true],
  ])("xx に一致する人がいなかった後、%s で開くかは %s", (query, expected) => {
    const state = 候補の状態を進める(aState(), {
      type: "noMatch",
      query: "xx",
    });

    expect(候補を開くか({ mention: { start: 0, query }, state })).toBe(
      expected,
    );
  });
});
