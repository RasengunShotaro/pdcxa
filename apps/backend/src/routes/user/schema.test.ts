import { describe, expect, it } from "vitest";
import { searchUsersQuerySchema, userDetailsQuerySchema } from "./schema";

describe("userDetailsQuerySchema の userIds 解析", () => {
  it("カンマ結合の単一クエリ文字列を配列に分割する", () => {
    const result = userDetailsQuerySchema.parse({ userIds: "user_a,user_b" });

    expect(result.userIds).toEqual(["user_a", "user_b"]);
  });

  it("単一値を1要素の配列に正規化する", () => {
    const result = userDetailsQuerySchema.parse({ userIds: "user_solo" });

    expect(result.userIds).toEqual(["user_solo"]);
  });

  it("繰り返しクエリ由来の配列はそのまま受け入れる", () => {
    const result = userDetailsQuerySchema.parse({
      userIds: ["user_a", "user_b"],
    });

    expect(result.userIds).toEqual(["user_a", "user_b"]);
  });
});

describe("searchUsersQuerySchema の q", () => {
  it.each([
    ["空文字", ""],
    ["空白だけ", "  "],
    ["65字", "a".repeat(65)],
  ])("%s を受け付けない", (_, q) => {
    const result = searchUsersQuerySchema.safeParse({ q });

    expect(result.success).toBe(false);
  });

  it("前後の空白を除いて受け取る", () => {
    const result = searchUsersQuerySchema.parse({ q: " 田中 " });

    expect(result.q).toBe("田中");
  });

  it("64字まで受け付ける", () => {
    const result = searchUsersQuerySchema.parse({ q: "a".repeat(64) });

    expect(result.q).toHaveLength(64);
  });
});
