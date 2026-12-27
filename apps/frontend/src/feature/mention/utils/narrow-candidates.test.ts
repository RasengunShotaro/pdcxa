import { describe, expect, it } from "vitest";
import type { MentionCandidate } from "../types";
import { 今の入力に合う人に絞る } from "./narrow-candidates";

const 田中: MentionCandidate = {
  id: "user_tanaka",
  userFullName: "太郎 田中",
  userName: "Tanaka",
  imageUrl: "",
};
const 佐藤: MentionCandidate = {
  id: "user_haruka",
  userFullName: "遥 佐藤",
  userName: "haruka",
  imageUrl: "",
};

describe("今の入力に合う人に絞る", () => {
  it.each(["tana", "TANA", "ｔａｎａ", "田中", "太郎", "田中太郎", "太郎田中"])(
    "%s と打つと田中さんだけが残る",
    (query) => {
      const result = 今の入力に合う人に絞る({
        candidates: [佐藤, 田中],
        query,
      });

      expect(result).toEqual([田中]);
    },
  );

  it("誰にも合わなければ誰も残さない", () => {
    const result = 今の入力に合う人に絞る({
      candidates: [佐藤, 田中],
      query: "ren",
    });

    expect(result).toEqual([]);
  });
});
