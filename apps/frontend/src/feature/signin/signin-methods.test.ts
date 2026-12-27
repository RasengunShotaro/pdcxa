import { describe, expect, it } from "vitest";
import { ログイン手段を決める } from "./signin-methods";

const 端末の様子 = (
  overrides: Partial<Parameters<typeof ログイン手段を決める>[0]> = {},
): Parameters<typeof ログイン手段を決める>[0] => ({
  パスキー対応: true,
  使ったことがある: false,
  パスキーに失敗した: false,
  メールを選んだ: false,
  ...overrides,
});

describe("ログイン手段を決める", () => {
  it.each([
    [{ 使ったことがある: true }, { パスキー: true, メール: false }],
    [
      { 使ったことがある: true, パスキーに失敗した: true },
      { パスキー: true, メール: true },
    ],
    [
      { 使ったことがある: true, メールを選んだ: true },
      { パスキー: true, メール: true },
    ],
    [{ 使ったことがある: false }, { パスキー: true, メール: true }],
    [
      { パスキー対応: false, 使ったことがある: true },
      { パスキー: false, メール: true },
    ],
  ])("%o のとき %o を出す", (state, expected) => {
    expect(ログイン手段を決める(端末の様子(state))).toEqual(expected);
  });
});
