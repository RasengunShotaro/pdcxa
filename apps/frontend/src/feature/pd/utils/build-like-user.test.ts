import { describe, expect, test } from "vitest";
import { buildLikeUser } from "./build-like-user";

describe("buildLikeUser", () => {
  test("フルネームがあればそのまま表示名にする", () => {
    const result = buildLikeUser({
      id: "me",
      displayName: "山田 太郎",
      imageUrl: "https://example.com/me.jpg",
    });

    expect(result).toEqual({
      userId: "me",
      userFullName: "山田 太郎",
      imageUrl: "https://example.com/me.jpg",
      userName: "",
    });
  });

  test("表示名が無いときは表示名を空にする", () => {
    const result = buildLikeUser({
      id: "me",
      displayName: null,
      imageUrl: "",
    });

    expect(result.userFullName).toBe("");
  });

  test("アイコンが無い人の画像は空にする", () => {
    const result = buildLikeUser({
      id: "me",
      displayName: "太郎 山田",
      imageUrl: null,
    });

    expect(result.imageUrl).toBe("");
  });

  test("ユーザーが居ないときは識別子を空にする", () => {
    const result = buildLikeUser(null);

    expect(result.userId).toBe("");
  });
});
