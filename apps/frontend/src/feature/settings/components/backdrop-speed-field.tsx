"use client";

import { useId, useState } from "react";
import {
  skySpeedValueText,
  sliderFromSpeed,
  speedFromSlider,
} from "@/components/elements/backdrops/sky/sky-speed";
import { Slider } from "@/components/ui/slider";

interface BackdropSpeedFieldProps {
  speed: number;
  lockedReason: string | null;
  onPreview: (speed: number) => void;
  onCommit: (speed: number) => void;
}

const NORMAL_POSITION = 0.5;
const SLIDER_STEP = 0.05;

export function BackdropSpeedField({
  speed,
  lockedReason,
  onPreview,
  onCommit,
}: BackdropSpeedFieldProps) {
  const labelId = useId();
  const reasonId = useId();
  const [draft, setDraft] = useState<number | null>(null);
  const shown = draft ?? speed;
  const valueText = skySpeedValueText(shown);

  const handleChange = ([position = NORMAL_POSITION]: number[]) => {
    const next = speedFromSlider(position);
    setDraft(next);
    onPreview(next);
  };

  const handleCommit = ([position = NORMAL_POSITION]: number[]) => {
    setDraft(null);
    onCommit(speedFromSlider(position));
  };

  return (
    <div className="border-t border-line px-3.5 pt-3 pb-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[0.9375rem] leading-[1.4] text-ink" id={labelId}>
          背景の速さ
        </span>
        <span aria-hidden="true" className="text-[0.8125rem] text-ink-3">
          {valueText}
        </span>
      </div>
      <Slider
        className="mt-3"
        disabled={lockedReason !== null}
        max={1}
        min={0}
        onValueChange={handleChange}
        onValueCommit={handleCommit}
        step={SLIDER_STEP}
        thumbProps={{
          "aria-describedby": lockedReason === null ? undefined : reasonId,
          "aria-labelledby": labelId,
          "aria-valuetext": valueText,
        }}
        value={[sliderFromSpeed(shown)]}
      />
      <div
        aria-hidden="true"
        className="mt-1.5 grid grid-cols-3 text-[0.75rem] text-ink-3"
      >
        <span>静止</span>
        <span className="text-center">普通</span>
        <span className="text-right">CRAZY</span>
      </div>
      {lockedReason === null ? null : (
        <p className="mt-1.5 text-[0.8125rem] text-ink-3" id={reasonId}>
          {lockedReason}
        </p>
      )}
    </div>
  );
}
