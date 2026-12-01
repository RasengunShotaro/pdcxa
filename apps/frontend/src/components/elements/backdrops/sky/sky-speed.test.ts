import { describe, expect, it } from "vitest";
import {
  resolveSkySpeed,
  skySpeedValueText,
  sliderFromSpeed,
  speedFromSlider,
} from "./sky-speed";

describe("speedFromSlider", () => {
  it("左端では空が止まる", () => {
    const speed = speedFromSlider(0);

    expect(speed).toBe(0);
  });

  it("中央は普通の速さになる", () => {
    const speed = speedFromSlider(0.5);

    expect(speed).toBe(1);
  });

  it("普通の少し手前で離すと、普通の速さに吸着する", () => {
    const speed = speedFromSlider(0.53);

    expect(speed).toBe(1);
  });

  it("右端は CRAZY の速さになる", () => {
    const speed = speedFromSlider(1);

    expect(speed).toBe(1440);
  });

  it("目盛りは対数で、普通と CRAZY の中間は約 38 倍になる", () => {
    const speed = speedFromSlider(0.75);

    expect(speed).toBeGreaterThan(37);
    expect(speed).toBeLessThan(39);
  });
});

describe("sliderFromSpeed", () => {
  it("CRAZY の速さは右端に置く", () => {
    const position = sliderFromSpeed(1440);

    expect(position).toBe(1);
  });

  it("止まった空は左端に置く", () => {
    const position = sliderFromSpeed(0);

    expect(position).toBe(0);
  });

  it("普通の速さは中央に置く", () => {
    const position = sliderFromSpeed(1);

    expect(position).toBe(0.5);
  });
});

describe("resolveSkySpeed", () => {
  it.each([
    ["文字列", "fast"],
    ["負の数", -1],
    ["CRAZY を超える数", 2000],
    ["数でない値", Number.NaN],
    ["保存されていない値", undefined],
  ])("%s は普通の速さとして読む", (_, value) => {
    const speed = resolveSkySpeed(value);

    expect(speed).toBe(1);
  });

  it("範囲内の倍率はそのまま読む", () => {
    const speed = resolveSkySpeed(120);

    expect(speed).toBe(120);
  });
});

describe("skySpeedValueText", () => {
  it.each([
    [0, "静止"],
    [1, "普通（1 倍）"],
    [1440, "CRAZY（1440 倍）"],
    [120, "約 120 倍"],
    [0.25, "約 0.25 倍"],
  ])("倍率 %s は「%s」と読み上げる", (speed, text) => {
    const valueText = skySpeedValueText(speed);

    expect(valueText).toBe(text);
  });
});
