import { describe, expect, it } from "vitest";
import type { MentionCandidate } from "../types";
import { 候補の表示を決める } from "./mention-view";

const 太郎: MentionCandidate = {
  id: "user_taro",
  userFullName: "太郎 田中",
  userName: "taro",
  imageUrl: "",
};
const 花子: MentionCandidate = {
  ...太郎,
  id: "user_hanako",
  userName: "hanako",
};

type 入力 = Parameters<typeof 候補の表示を決める>[0];

const anInput = (overrides: Partial<入力> = {}): 入力 => ({
  query: "ta",
  suggestions: [花子],
  results: null,
  isSettled: false,
  isError: false,
  isSlow: false,
  ...overrides,
});

describe("候補の表示を決める", () => {
  it.each<[string, Partial<入力>, ReturnType<typeof 候補の表示を決める>]>([
    [
      "@ だけなら手元の人を出す",
      { query: "" },
      { kind: "candidates", candidates: [花子] },
    ],
    [
      "@ だけで手元に人がいなければ入力を促す",
      { query: "", suggestions: [] },
      { kind: "hint" },
    ],
    [
      "検索で見つかった人を出す",
      { isSettled: true, results: [太郎] },
      { kind: "candidates", candidates: [太郎] },
    ],
    [
      "検索で誰も見つからなければ一致なしを出す",
      { isSettled: true, results: [] },
      { kind: "empty" },
    ],
    [
      "検索に失敗したら失敗を出す",
      { isSettled: true, isError: true },
      { kind: "error" },
    ],
    [
      "次の結果を待つ間は前の結果のうち入力に合う人を残す",
      { results: [花子, 太郎], isSlow: true },
      { kind: "candidates", candidates: [太郎] },
    ],
    [
      "最初の検索を待つ間は手元の人のうち入力に合う人だけを残す",
      { suggestions: [花子, 太郎] },
      { kind: "candidates", candidates: [太郎] },
    ],
    [
      "最初の検索を待つ間に手元の誰も入力に合わなければ読み込み中を出す",
      {},
      { kind: "loading" },
    ],
    [
      "手元に人がいなければ検索を待ち始めた直後も入力を促す",
      { suggestions: [] },
      { kind: "hint" },
    ],
    [
      "次の結果を待つ間に前の結果の誰も入力に合わなければ読み込み中を出す",
      { query: "tak", results: [太郎] },
      { kind: "loading" },
    ],
    [
      "最初の検索が長引いたら読み込み中を出す",
      { isSlow: true },
      { kind: "loading" },
    ],
    [
      "一致なしの後の検索が長引いたら読み込み中を出す",
      { results: [], isSlow: true },
      { kind: "loading" },
    ],
    [
      "失敗の直後に文字を足しても失敗を残す",
      { isError: true },
      { kind: "error" },
    ],
  ])("%s", (_, overrides, expected) => {
    expect(候補の表示を決める(anInput(overrides))).toEqual(expected);
  });
});
