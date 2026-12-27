import { describe, expect, it } from "vitest";
import { ApiError } from "../api-error";
import {
  自分の情報の状態を決める,
  自分の情報を取り直すか,
} from "./current-user-state";
import type { AuthUser } from "./types";

const aUser = (overrides: Partial<AuthUser> = {}): AuthUser => ({
  id: "user_a",
  displayName: "太郎",
  imageUrl: null,
  userName: "taro",
  email: "taro@example.com",
  ...overrides,
});

describe("自分の情報の状態", () => {
  it("まだ届いていなければ、読み込み中にする", () => {
    expect(自分の情報の状態を決める({ user: null, error: null })).toEqual({
      status: "loading",
      user: null,
    });
  });

  it("届く前に失敗したら、読み込み中と区別する", () => {
    expect(
      自分の情報の状態を決める({ user: null, error: new ApiError(500) }),
    ).toEqual({ status: "failed", user: null });
  });

  it("届いた後の取り直しに失敗しても、届いた情報を使い続ける", () => {
    const user = aUser();

    expect(
      自分の情報の状態を決める({ user, error: new ApiError(500) }),
    ).toEqual({ status: "ready", user });
  });

  it("ログインが切れているときは、ログイン画面へ移るまで失敗と伝えない", () => {
    expect(
      自分の情報の状態を決める({ user: null, error: new ApiError(401) }),
    ).toEqual({ status: "loading", user: null });
  });
});

describe("自分の情報の自動の取り直し", () => {
  it.each([
    { error: new ApiError(500), failureCount: 0, expected: true },
    {
      error: new TypeError("Failed to fetch"),
      failureCount: 0,
      expected: true,
    },
    { error: new ApiError(401), failureCount: 0, expected: false },
    { error: new ApiError(404), failureCount: 0, expected: false },
    { error: new ApiError(500), failureCount: 10, expected: false },
  ])(
    "$error.message が $failureCount 回続いた後は $expected",
    ({ error, failureCount, expected }) => {
      expect(自分の情報を取り直すか({ failureCount, error })).toBe(expected);
    },
  );
});
