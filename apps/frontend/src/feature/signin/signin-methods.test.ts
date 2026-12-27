import { describe, expect, it } from "vitest";
import { ログイン手段を決める } from "./signin-methods";

describe("ログイン手段を決める", () => {
  it.each([
    [
      { パスキー対応: true, 使ったことがある: true, パスキーに失敗した: false },
      { パスキー: true, メール: false },
    ],
    [
      { パスキー対応: true, 使ったことがある: true, パスキーに失敗した: true },
      { パスキー: true, メール: true },
    ],
    [
      {
        パスキー対応: true,
        使ったことがある: false,
        パスキーに失敗した: false,
      },
      { パスキー: true, メール: true },
    ],
    [
      {
        パスキー対応: false,
        使ったことがある: true,
        パスキーに失敗した: false,
      },
      { パスキー: false, メール: true },
    ],
  ])("%o のとき %o を出す", (state, expected) => {
    expect(ログイン手段を決める(state)).toEqual(expected);
  });
});
