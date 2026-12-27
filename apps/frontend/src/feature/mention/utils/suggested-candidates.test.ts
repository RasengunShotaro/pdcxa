import { describe, expect, it } from "vitest";
import type { MentionCandidate } from "../types";
import {
  PDに関わる人を新しい順に並べる,
  最初に出す候補を選ぶ,
} from "./suggested-candidates";

const aCandidate = (
  overrides: Partial<MentionCandidate> = {},
): MentionCandidate => ({
  id: "user_default",
  userFullName: "太郎 田中",
  userName: "default",
  imageUrl: "",
  ...overrides,
});

describe("最初に出す候補を選ぶ", () => {
  it("自分を出さない", () => {
    const users = [aCandidate({ id: "me" }), aCandidate({ id: "other" })];

    const result = 最初に出す候補を選ぶ({ users, 自分のID: "me" });

    expect(result.map(({ id }) => id)).toEqual(["other"]);
  });

  it("ID を設定していない人を出さない", () => {
    const users = [aCandidate({ userName: "" })];

    expect(最初に出す候補を選ぶ({ users, 自分のID: "me" })).toEqual([]);
  });

  it("同じ人は最初の1回だけ出す", () => {
    const users = ["a", "b", "a"].map((id) => aCandidate({ id }));

    const result = 最初に出す候補を選ぶ({ users, 自分のID: "me" });

    expect(result.map(({ id }) => id)).toEqual(["a", "b"]);
  });

  it("先頭の6人までにとどめる", () => {
    const users = ["a", "b", "c", "d", "e", "f", "g"].map((id) =>
      aCandidate({ id }),
    );

    const result = 最初に出す候補を選ぶ({ users, 自分のID: "me" });

    expect(result.map(({ id }) => id)).toEqual(["a", "b", "c", "d", "e", "f"]);
  });
});

describe("PDに関わる人を新しい順に並べる", () => {
  it("PDの投稿者の後に、RePdした人を新しい順で続ける", () => {
    const result = PDに関わる人を新しい順に並べる({
      投稿者: aCandidate({ id: "author" }),
      rePds: [
        {
          createdAt: "2026-06-24T01:00:00.000Z",
          userDetail: aCandidate({ id: "old" }),
        },
        {
          createdAt: "2026-06-24T03:00:00.000Z",
          userDetail: aCandidate({ id: "new" }),
        },
      ],
    });

    expect(result.map(({ id }) => id)).toEqual(["author", "new", "old"]);
  });
});
