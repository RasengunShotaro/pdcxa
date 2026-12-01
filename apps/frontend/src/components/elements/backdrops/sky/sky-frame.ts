import { SKY_SPEED_CRAZY } from "./sky-speed";

export const FRAME_UNIFORM_FLOAT_COUNT = 28;
export const CLOUD_UNIFORM_FLOAT_COUNT = 16;
export const ATMOSPHERE_UNIFORM_FLOAT_COUNT = 12;
export const SKY_OVERSCAN = 1.07;
export const MOTION_INTENSITY = 1.8;

const MAX_PIXEL_RATIO = 2;
const MAX_RENDER_EDGE = 5120;
const DAY_FRAME_INTERVAL_MS = 1000 / 24;
const NIGHT_FRAME_INTERVAL_MS = 1000 / 15;
const MAX_FRAME_LOAD = 4;
const LATE_FRAME_GAP_MS = 45;
const FRAME_TOLERANCE_MS = 2;
const RENDER_SCALE_STEP = 0.25;
const MIN_RENDER_SCALE = 0.5;
const MODE_FADE_MS = 700;
const STILL_TIME_SECONDS = 4;
const HEIGHT_CHANGE_TOLERANCE = 0.15;
const VERTICAL_HALF_FOV = (24 * Math.PI) / 180;
const MAX_HORIZONTAL_HALF_FOV = (54 * Math.PI) / 180;
const VIEW_PITCH = (36 * Math.PI) / 180;
const SUN_AZIMUTH = (-34 * Math.PI) / 180;
const SUN_ELEVATION = (66 * Math.PI) / 180;
const NIGHT_TURN_PERIOD_SECONDS = 260;
const POINTER_EASE_MS = 900;
const FULL_TURN = 2 * Math.PI;
const STAR_TURN_RADIANS_PER_SECOND = FULL_TURN / 86164;
const TRAIL_EXPOSURE_SECONDS = 6;
const FAINT_STAR_FLOOR = 0.25;

export type SkyMotion = "animate" | "still" | "off";

export interface RenderSize {
  readonly width: number;
  readonly height: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface SkyView {
  readonly tanHalfFovX: number;
  readonly tanHalfFovY: number;
  readonly pitch: number;
}

export type Direction = readonly [number, number, number];

export interface MotionAmounts {
  readonly panRadiansPerSecond: number;
  readonly windMetersPerSecond: number;
  readonly cloudEvolution: number;
  readonly nightTurn: number;
  readonly starTwinkle: number;
  readonly meteorSlotSeconds: number;
  readonly pointerReach: number;
}

export const computeRenderSize = ({
  cssWidth,
  cssHeight,
  pixelRatio,
}: {
  readonly cssWidth: number;
  readonly cssHeight: number;
  readonly pixelRatio: number;
}): RenderSize => {
  const ratio = Math.min(MAX_PIXEL_RATIO, Math.max(1, pixelRatio));
  const scaledWidth = Math.max(1, cssWidth * ratio);
  const scaledHeight = Math.max(1, cssHeight * ratio);
  const shrink = Math.min(
    1,
    MAX_RENDER_EDGE / Math.max(scaledWidth, scaledHeight),
  );
  return {
    width: Math.max(1, Math.round(scaledWidth * shrink)),
    height: Math.max(1, Math.round(scaledHeight * shrink)),
  };
};

export const needsResize = ({
  current,
  next,
}: {
  readonly current: RenderSize | null;
  readonly next: RenderSize;
}): boolean => {
  if (!current) return true;
  if (current.width !== next.width) return true;
  const heightChange = Math.abs(current.height - next.height) / current.height;
  return heightChange > HEIGHT_CHANGE_TOLERANCE;
};

export const frameInterval = ({
  mode,
  load,
}: {
  readonly mode: number;
  readonly load: number;
}): number => {
  const clamped = Math.min(1, Math.max(0, mode));
  const base =
    DAY_FRAME_INTERVAL_MS +
    (NIGHT_FRAME_INTERVAL_MS - DAY_FRAME_INTERVAL_MS) * clamped;
  return base * load;
};

export const isFrameDue = ({
  now,
  lastFrameAt,
  intervalMs,
}: {
  readonly now: number;
  readonly lastFrameAt: number;
  readonly intervalMs: number;
}): boolean => now - lastFrameAt >= intervalMs - FRAME_TOLERANCE_MS;

export const adaptFrameLoad = ({
  load,
  gapAfterDrawMs,
}: {
  readonly load: number;
  readonly gapAfterDrawMs: number;
}): number => {
  if (gapAfterDrawMs > LATE_FRAME_GAP_MS) {
    return Math.min(MAX_FRAME_LOAD, load * 1.5);
  }
  return Math.max(1, load * 0.97);
};

export const nextRenderScale = ({
  scale,
  load,
}: {
  readonly scale: number;
  readonly load: number;
}): { readonly scale: number; readonly load: number } => {
  if (load < MAX_FRAME_LOAD || scale <= MIN_RENDER_SCALE) {
    return { scale, load };
  }
  return {
    scale: Math.max(MIN_RENDER_SCALE, scale - RENDER_SCALE_STEP),
    load: 1,
  };
};

const SOFTWARE_RENDERER_PATTERN =
  /swiftshader|llvmpipe|softpipe|software|basic render/i;

export const isSoftwareRenderer = (rendererName: string): boolean =>
  SOFTWARE_RENDERER_PATTERN.test(rendererName);

export const resolveMotion = ({
  reduceMotion,
  reduceTransparency,
  speed,
}: {
  readonly reduceMotion: boolean;
  readonly reduceTransparency: boolean;
  readonly speed: number;
}): SkyMotion => {
  if (reduceTransparency) return "off";
  return reduceMotion || speed === 0 ? "still" : "animate";
};

export const advanceStarTurn = ({
  angle,
  speed,
  deltaMs,
}: {
  readonly angle: number;
  readonly speed: number;
  readonly deltaMs: number;
}): number => {
  const next =
    angle +
    STAR_TURN_RADIANS_PER_SECOND * speed * (Math.max(0, deltaMs) / 1000);
  if (next >= 0 && next < FULL_TURN) return next;
  return ((next % FULL_TURN) + FULL_TURN) % FULL_TURN;
};

export const starTrailSpan = (speed: number): number =>
  STAR_TURN_RADIANS_PER_SECOND * Math.max(0, speed) * TRAIL_EXPOSURE_SECONDS;

const CRAZY_TRAIL_SPAN = starTrailSpan(SKY_SPEED_CRAZY);

export const MIN_TRAIL_SPAN = 0.0005;
export const FULL_TRAIL_SPAN = 0.01;

export const starTrailWeight = (span: number): number => {
  const progress = Math.min(
    1,
    Math.max(0, (span - MIN_TRAIL_SPAN) / (FULL_TRAIL_SPAN - MIN_TRAIL_SPAN)),
  );
  return progress * progress * (3 - 2 * progress);
};

export const faintStarFade = (span: number): number => {
  const progress = Math.min(1, Math.max(0, span / CRAZY_TRAIL_SPAN));
  const eased = progress * progress * (3 - 2 * progress);
  return 1 - (1 - FAINT_STAR_FLOOR) * eased;
};

export const advanceMode = ({
  current,
  target,
  deltaMs,
}: {
  readonly current: number;
  readonly target: number;
  readonly deltaMs: number;
}): number => {
  const step = Math.max(0, deltaMs) / MODE_FADE_MS;
  if (current < target) return Math.min(target, current + step);
  return Math.max(target, current - step);
};

export const easeMode = (progress: number): number => {
  const clamped = Math.min(1, Math.max(0, progress));
  return clamped * clamped * (3 - 2 * clamped);
};

export const sceneTime = ({
  motion,
  elapsedSeconds,
}: {
  readonly motion: SkyMotion;
  readonly elapsedSeconds: number;
}): number =>
  motion === "animate"
    ? STILL_TIME_SECONDS + elapsedSeconds
    : STILL_TIME_SECONDS;

export const motionAmounts = (intensity: number): MotionAmounts => {
  const level = Math.max(0, intensity);
  const gentle = Math.sqrt(level);
  return {
    panRadiansPerSecond: 0.0013 * level,
    windMetersPerSecond: 3.5 * level,
    cloudEvolution: 0.003 * level,
    nightTurn: 0.0075 * gentle,
    starTwinkle: Math.min(1, 0.32 * level ** 0.75),
    meteorSlotSeconds: 16 / Math.max(0.25, level),
    pointerReach: 0.0016 * level,
  };
};

export const MOTION = motionAmounts(MOTION_INTENSITY);

export const computeSkyView = (aspect: number): SkyView => {
  const safeAspect = Math.max(0.2, aspect);
  const tanHalfFovX = Math.min(
    Math.tan(MAX_HORIZONTAL_HALF_FOV),
    Math.tan(VERTICAL_HALF_FOV) * safeAspect,
  );
  return {
    tanHalfFovX,
    tanHalfFovY: tanHalfFovX / safeAspect,
    pitch: VIEW_PITCH,
  };
};

export const directionFromAngles = ({
  azimuth,
  elevation,
}: {
  readonly azimuth: number;
  readonly elevation: number;
}): Direction => [
  Math.sin(azimuth) * Math.cos(elevation),
  Math.sin(elevation),
  -Math.cos(azimuth) * Math.cos(elevation),
];

export const nightTurn = (time: number): number =>
  MOTION.nightTurn * Math.sin((2 * Math.PI * time) / NIGHT_TURN_PERIOD_SECONDS);

export const pointerParallax = (pointer: Point): Point => {
  const clamp = (value: number): number => Math.min(1, Math.max(0, value));
  return {
    x: (0.5 - clamp(pointer.x)) * 2 * MOTION.pointerReach,
    y: (0.5 - clamp(pointer.y)) * 2 * MOTION.pointerReach,
  };
};

export const easePointer = ({
  current,
  target,
  deltaMs,
}: {
  readonly current: Point;
  readonly target: Point;
  readonly deltaMs: number;
}): Point => {
  const blend = 1 - Math.exp(-Math.max(0, deltaMs) / POINTER_EASE_MS);
  return {
    x: current.x + (target.x - current.x) * blend,
    y: current.y + (target.y - current.y) * blend,
  };
};

const viewAndSun = (aspect: number): readonly number[] => {
  const view = computeSkyView(aspect);
  const sun = directionFromAngles({
    azimuth: SUN_AZIMUTH,
    elevation: SUN_ELEVATION,
  });
  return [
    view.tanHalfFovX,
    view.tanHalfFovY,
    Math.sin(view.pitch),
    Math.cos(view.pitch),
    sun[0],
    sun[1],
    sun[2],
  ];
};

export const packFrameUniforms = ({
  size,
  time,
  mode,
  pixelRatio,
  blend,
  cloudFade,
  turnToPrevious,
  turnToNext,
  pointer,
  starTurn,
  speed,
}: {
  readonly size: RenderSize;
  readonly time: number;
  readonly mode: number;
  readonly pixelRatio: number;
  readonly blend: number;
  readonly cloudFade: number;
  readonly turnToPrevious: number;
  readonly turnToNext: number;
  readonly pointer: Point;
  readonly starTurn: number;
  readonly speed: number;
}): Float32Array<ArrayBuffer> => {
  const trailSpan = starTrailSpan(speed);
  const uniforms = new Float32Array(FRAME_UNIFORM_FLOAT_COUNT);
  uniforms.set([
    size.width,
    size.height,
    time,
    easeMode(mode),
    ...viewAndSun(size.width / size.height),
    pixelRatio,
    blend,
    cloudFade,
    turnToPrevious,
    turnToNext,
    pointer.x,
    pointer.y,
    MOTION.starTwinkle,
    nightTurn(time) + starTurn,
    0,
    0,
    0,
    0,
    0,
    0,
    trailSpan,
    faintStarFade(trailSpan),
  ]);
  return uniforms;
};

export const packCloudUniforms = ({
  layerSize,
  viewAspect,
  time,
  pan,
}: {
  readonly layerSize: RenderSize;
  readonly viewAspect: number;
  readonly time: number;
  readonly pan: number;
}): Float32Array<ArrayBuffer> => {
  const uniforms = new Float32Array(CLOUD_UNIFORM_FLOAT_COUNT);
  uniforms.set([
    layerSize.width,
    layerSize.height,
    time,
    MOTION.cloudEvolution,
    ...viewAndSun(viewAspect),
    1,
    Math.cos(pan),
    Math.sin(pan),
    MOTION.windMetersPerSecond,
    0,
  ]);
  return uniforms;
};

export const packAtmosphereUniforms = ({
  size,
  viewAspect,
}: {
  readonly size: RenderSize;
  readonly viewAspect: number;
}): Float32Array<ArrayBuffer> => {
  const uniforms = new Float32Array(ATMOSPHERE_UNIFORM_FLOAT_COUNT);
  uniforms.set([size.width, size.height, 0, 0, ...viewAndSun(viewAspect), 1]);
  return uniforms;
};
