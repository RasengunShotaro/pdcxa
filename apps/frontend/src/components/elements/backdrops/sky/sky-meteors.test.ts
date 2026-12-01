import { describe, expect, it } from "vitest";
import {
  advanceMeteorClock,
  MAX_METEORS,
  meteorSlotSeconds,
  meteorTiming,
  packMeteorUniforms,
  type ShootingStar,
  visibleMeteors,
} from "./sky-meteors";

const watchSky = ({
  speed,
  trailWeight,
  frames,
}: {
  speed: number;
  trailWeight: number;
  frames: number;
}): ShootingStar[][] => {
  const seen: ShootingStar[][] = [];
  let clock = 0;
  for (let frame = 0; frame < frames; frame += 1) {
    clock = advanceMeteorClock({ clock, speed, deltaMs: 50 });
    seen.push([...visibleMeteors({ clock, speed, trailWeight })]);
  }
  return seen;
};

describe("meteorTiming", () => {
  it("早回ししていなければ、流れ星は約 1 秒かけて流れ、残らない", () => {
    const timing = meteorTiming(0);

    expect(timing).toEqual({ flightSeconds: 0.95, lingerSeconds: 0 });
  });

  it("早回しでは、流れ星は一瞬で走り切る", () => {
    const timing = meteorTiming(1);

    expect(timing.flightSeconds).toBeLessThan(0.2);
  });

  it("早回しでは、走った後も筋として 1 秒以上残る", () => {
    const timing = meteorTiming(1);

    expect(timing.lingerSeconds).toBeGreaterThan(1);
  });
});

describe("meteorSlotSeconds", () => {
  it("普通より遅くしても、流れ星の間隔は普通のまま", () => {
    const slow = meteorSlotSeconds(0.5);

    expect(slow).toBe(meteorSlotSeconds(1));
  });

  it("CRAZY でも、流れ星の間隔は 0.1 秒より詰めない", () => {
    const crazy = meteorSlotSeconds(1440);

    expect(crazy).toBeGreaterThanOrEqual(0.1);
  });
});

describe("advanceMeteorClock", () => {
  it("止まった空では流れ星の時計が進まない", () => {
    const clock = advanceMeteorClock({ clock: 3.2, speed: 0, deltaMs: 1000 });

    expect(clock).toBe(3.2);
  });

  it("速いほど流れ星の時計が早く進む", () => {
    const normal = advanceMeteorClock({ clock: 0, speed: 1, deltaMs: 1000 });
    const fast = advanceMeteorClock({ clock: 0, speed: 20, deltaMs: 1000 });

    expect(fast).toBeGreaterThan(normal);
  });
});

describe("visibleMeteors", () => {
  it("普通の速さでは、流れ星はときどき現れ、常には出ていない", () => {
    const seen = watchSky({ speed: 1, trailWeight: 0, frames: 6000 });

    const share = seen.filter((meteors) => meteors.length > 0).length / 6000;

    expect(share).toBeGreaterThan(0.01);
    expect(share).toBeLessThan(0.2);
  });

  it("CRAZY では、平均して 5 つ以上の流れ星が同時に見える", () => {
    const seen = watchSky({ speed: 1440, trailWeight: 1, frames: 400 });

    const total = seen.reduce((sum, meteors) => sum + meteors.length, 0);

    expect(total / 400).toBeGreaterThanOrEqual(5);
  });

  it("CRAZY でも、同時に描く流れ星は上限を超えない", () => {
    const seen = watchSky({ speed: 1440, trailWeight: 1, frames: 400 });

    const most = Math.max(...seen.map((meteors) => meteors.length));

    expect(most).toBeLessThanOrEqual(MAX_METEORS);
  });

  it("CRAZY では、走り終えた流れ星が端から端までの筋として残る", () => {
    const seen = watchSky({ speed: 1440, trailWeight: 1, frames: 400 });

    const lingering = seen
      .flat()
      .filter((meteor) => meteor.tail === 0 && meteor.head === 1);

    expect(lingering.length).toBeGreaterThan(0);
  });

  it("流れ星は空の上半分から下向きに進み、筋は始点から終点の間に収まる", () => {
    const seen = watchSky({ speed: 1440, trailWeight: 1, frames: 400 });

    const allInside = seen
      .flat()
      .every(
        (meteor) =>
          meteor.from.y < 0.5 &&
          meteor.to.y > meteor.from.y &&
          meteor.tail >= 0 &&
          meteor.tail <= meteor.head &&
          meteor.head <= 1,
      );

    expect(allInside).toBe(true);
  });

  it("同じ時計の値なら同じ流れ星になる", () => {
    const first = visibleMeteors({ clock: 812.3, speed: 1440, trailWeight: 1 });
    const second = visibleMeteors({
      clock: 812.3,
      speed: 1440,
      trailWeight: 1,
    });

    expect(first).toEqual(second);
  });
});

describe("packMeteorUniforms", () => {
  it("流れ星が無い枠は明るさ 0 で埋め、決まった個数に詰める", () => {
    const uniforms = packMeteorUniforms([]);

    expect(uniforms).toHaveLength(MAX_METEORS * 8);
    expect(Array.from(uniforms).every((value) => value === 0)).toBe(true);
  });
});
