import { describe, expect, it } from "vitest";
import { 案内を出すか } from "./passkey-prompt";

const aCondition = (
  overrides: Partial<Parameters<typeof 案内を出すか>[0]> = {},
) => ({
  対応: true,
  印がある: false,
  後でを選んだ日時: null,
  now: new Date("2027-01-31T09:00:00Z"),
  ...overrides,
});

describe("案内を出すか", () => {
  it("対応した端末でパスキーを使ったことが無ければ出す", () => {
    expect(案内を出すか(aCondition())).toBe(true);
  });

  it("この端末でパスキーを使ったことがあれば出さない", () => {
    expect(案内を出すか(aCondition({ 印がある: true }))).toBe(false);
  });

  it("パスキーに対応していない端末には出さない", () => {
    expect(案内を出すか(aCondition({ 対応: false }))).toBe(false);
  });

  it("「あとで」を選んでから29日のあいだは出さない", () => {
    const 後でを選んだ日時 = new Date("2027-01-02T09:00:00Z");

    expect(案内を出すか(aCondition({ 後でを選んだ日時 }))).toBe(false);
  });

  it("「あとで」を選んでから30日たつとまた出す", () => {
    const 後でを選んだ日時 = new Date("2027-01-01T09:00:00Z");

    expect(案内を出すか(aCondition({ 後でを選んだ日時 }))).toBe(true);
  });
});
