import { MOTION, type Point } from "./sky-frame";

export const MAX_METEORS = 16;

const METEOR_CHANCE = 0.7;
const NORMAL_FLIGHT_SECONDS = 0.95;
const RUSHED_FLIGHT_SECONDS = 0.08;
const RUSHED_LINGER_SECONDS = 1.8;
const MIN_SLOT_SECONDS = 0.12;
const NORMAL_TAIL = 0.38;
const MAX_LOOKBACK_SLOTS = 64;

export interface ShootingStar {
  readonly from: Point;
  readonly to: Point;
  readonly head: number;
  readonly tail: number;
  readonly brightness: number;
  readonly flight: number;
}

export interface MeteorTiming {
  readonly flightSeconds: number;
  readonly lingerSeconds: number;
}

const hashUnit = ({
  slot,
  salt,
}: {
  readonly slot: number;
  readonly salt: number;
}): number => {
  const mixed = Math.imul(slot ^ (salt * 0x9e3779b1), 0x85ebca6b);
  const scrambled = Math.imul(mixed ^ (mixed >>> 13), 0xc2b2ae35);
  return ((scrambled ^ (scrambled >>> 16)) >>> 0) / 4294967296;
};

const clampUnit = (value: number): number => Math.min(1, Math.max(0, value));

export const meteorTiming = (trailWeight: number): MeteorTiming => {
  const weight = clampUnit(trailWeight);
  return {
    flightSeconds:
      NORMAL_FLIGHT_SECONDS +
      (RUSHED_FLIGHT_SECONDS - NORMAL_FLIGHT_SECONDS) * weight,
    lingerSeconds: RUSHED_LINGER_SECONDS * weight,
  };
};

export const meteorSlotSeconds = (speed: number): number =>
  Math.max(MIN_SLOT_SECONDS, MOTION.meteorSlotSeconds / Math.max(1, speed));

export const advanceMeteorClock = ({
  clock,
  speed,
  deltaMs,
}: {
  readonly clock: number;
  readonly speed: number;
  readonly deltaMs: number;
}): number => {
  if (speed <= 0) return clock;
  return clock + Math.max(0, deltaMs) / 1000 / meteorSlotSeconds(speed);
};

const meteorInSlot = ({
  slot,
  clock,
  slotSeconds,
  timing,
  weight,
}: {
  readonly slot: number;
  readonly clock: number;
  readonly slotSeconds: number;
  readonly timing: MeteorTiming;
  readonly weight: number;
}): ShootingStar | null => {
  const unit = (salt: number): number => hashUnit({ slot, salt });
  if (unit(1) > METEOR_CHANCE) return null;
  const room = Math.max(0, 1 - timing.flightSeconds / slotSeconds);
  const age = (clock - (slot + unit(2) * room)) * slotSeconds;
  const life = timing.flightSeconds + timing.lingerSeconds;
  if (age <= 0 || age >= life) return null;
  const from = { x: 0.12 + 0.76 * unit(3), y: 0.06 + 0.38 * unit(4) };
  const heading = unit(5) < 0.5 ? -1 : 1;
  const slope = 0.35 + 0.5 * unit(6);
  const length = 0.16 + 0.14 * unit(7);
  const run = length / Math.hypot(1, slope);
  const to = { x: from.x + heading * run, y: from.y + slope * run };
  const intensity = 0.55 + 0.45 * unit(8);
  if (age < timing.flightSeconds) {
    const progress = age / timing.flightSeconds;
    const flash = Math.sin(Math.PI * progress) * (1 - weight) + weight;
    return {
      from,
      to,
      head: progress,
      tail: Math.max(0, progress - (NORMAL_TAIL + (1 - NORMAL_TAIL) * weight)),
      brightness: intensity * flash,
      flight: 1,
    };
  }
  const remaining = 1 - (age - timing.flightSeconds) / timing.lingerSeconds;
  return {
    from,
    to,
    head: 1,
    tail: 0,
    brightness: intensity * weight * remaining * remaining,
    flight: 0,
  };
};

export const visibleMeteors = ({
  clock,
  speed,
  trailWeight,
}: {
  readonly clock: number;
  readonly speed: number;
  readonly trailWeight: number;
}): readonly ShootingStar[] => {
  const weight = clampUnit(trailWeight);
  const slotSeconds = meteorSlotSeconds(speed);
  const timing = meteorTiming(weight);
  const lifeSlots = (timing.flightSeconds + timing.lingerSeconds) / slotSeconds;
  const lookback = Math.min(MAX_LOOKBACK_SLOTS, Math.ceil(lifeSlots) + 1);
  const newest = Math.floor(clock);
  const meteors: ShootingStar[] = [];
  for (let offset = 0; offset <= lookback; offset += 1) {
    const slot = newest - offset;
    if (slot < 0 || meteors.length >= MAX_METEORS) break;
    const meteor = meteorInSlot({ slot, clock, slotSeconds, timing, weight });
    if (meteor) meteors.push(meteor);
  }
  return meteors;
};

export const packMeteorUniforms = (
  meteors: readonly ShootingStar[],
): Float32Array<ArrayBuffer> => {
  const uniforms = new Float32Array(MAX_METEORS * 8);
  meteors.slice(0, MAX_METEORS).forEach((meteor, index) => {
    uniforms.set(
      [meteor.from.x, meteor.from.y, meteor.to.x, meteor.to.y],
      index * 4,
    );
    uniforms.set(
      [meteor.head, meteor.tail, meteor.brightness, meteor.flight],
      MAX_METEORS * 4 + index * 4,
    );
  });
  return uniforms;
};
