import { describe, expect, it } from "vitest";
import { いいねボタンの名前を決める, 自分のいいねを調べる } from "./my-like";

describe("自分がいいねしたか", () => {
  it.each([
    { userId: "me", expected: "liked" },
    { userId: "other", expected: "notLiked" },
    { userId: null, expected: "unknown" },
  ])("自分が $userId のときは $expected", ({ userId, expected }) => {
    expect(自分のいいねを調べる({ likes: [{ userId: "me" }], userId })).toBe(
      expected,
    );
  });
});

describe("いいねボタンの名前", () => {
  it.each([
    { myLike: "liked" as const, expected: "3件のいいね、いいね済み" },
    { myLike: "notLiked" as const, expected: "3件のいいね、未いいね" },
    {
      myLike: "unknown" as const,
      expected: "3件のいいね、いいね済みかどうかを確認できていません",
    },
  ])("$myLike のときは「$expected」", ({ myLike, expected }) => {
    expect(いいねボタンの名前を決める({ likeCount: 3, myLike })).toBe(expected);
  });
});
