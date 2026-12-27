import { describe, expect, it } from "vitest";
import { ログイン方法の変更を知らせる期間か } from "./method-change-period";

describe("ログイン方法の変更を知らせる期間か", () => {
  it("日本時間の1月30日が終わる直前までは知らせる", () => {
    const now = new Date("2027-01-30T23:59:59+09:00");

    expect(ログイン方法の変更を知らせる期間か(now)).toBe(true);
  });

  it("日本時間の1月31日になると知らせない", () => {
    const now = new Date("2027-01-31T00:00:00+09:00");

    expect(ログイン方法の変更を知らせる期間か(now)).toBe(false);
  });
});
