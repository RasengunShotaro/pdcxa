export const SKY_SPEED_NORMAL = 1;
export const SKY_SPEED_CRAZY = 1440;

const NORMAL_POSITION = 0.5;
const NORMAL_SNAP = 0.04;

export const speedFromSlider = (position: number): number => {
  if (position <= 0) return 0;
  if (Math.abs(position - NORMAL_POSITION) <= NORMAL_SNAP) {
    return SKY_SPEED_NORMAL;
  }
  const clamped = Math.min(1, position);
  return SKY_SPEED_CRAZY ** (2 * clamped - 1);
};

export const sliderFromSpeed = (speed: number): number => {
  if (speed <= 0) return 0;
  const position = (Math.log(speed) / Math.log(SKY_SPEED_CRAZY) + 1) / 2;
  return Math.min(1, Math.max(0, position));
};

export const resolveSkySpeed = (value: unknown): number => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return SKY_SPEED_NORMAL;
  }
  if (value < 0 || value > SKY_SPEED_CRAZY) return SKY_SPEED_NORMAL;
  return value;
};

export const skySpeedValueText = (speed: number): string => {
  if (speed === 0) return "静止";
  if (speed === SKY_SPEED_NORMAL) return "普通（1 倍）";
  if (speed === SKY_SPEED_CRAZY) return `CRAZY（${SKY_SPEED_CRAZY} 倍）`;
  const rounded = speed >= 1 ? String(Math.round(speed)) : speed.toFixed(2);
  return `約 ${rounded} 倍`;
};
