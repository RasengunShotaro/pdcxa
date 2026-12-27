"use client";

import type { LucideIcon } from "lucide-react";
import { m, useReducedMotionConfig } from "motion/react";
import { IconCircle } from "@/components/elements/icon-circle";
import { EASE_OUT } from "@/components/elements/motion-timing";

interface WelcomeMarkProps {
  icon: LucideIcon;
}

const RIPPLE_SECONDS = 1.8;
const EXTRA_RIPPLES = 2;

export function WelcomeMark({ icon }: WelcomeMarkProps) {
  const reducesMotion = useReducedMotionConfig();
  return (
    <div className="relative grid place-items-center">
      {reducesMotion ? null : (
        <m.span
          animate={{ opacity: 0, scale: 1.6 }}
          aria-hidden="true"
          className="absolute size-20 rounded-full border-2 border-primary-300"
          initial={{ opacity: 0.8, scale: 1 }}
          transition={{
            duration: RIPPLE_SECONDS,
            ease: EASE_OUT,
            repeat: EXTRA_RIPPLES,
          }}
        />
      )}
      <IconCircle icon={icon} pops size="large" />
    </div>
  );
}
