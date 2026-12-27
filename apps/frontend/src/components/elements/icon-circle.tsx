"use client";

import type { LucideIcon } from "lucide-react";
import { m, useReducedMotionConfig } from "motion/react";
import { cn } from "@/lib/utils";
import { EASE_OUT, SLOW_SECONDS } from "./motion-timing";

const CIRCLE_SIZE = {
  small: { circle: "size-10", icon: "size-5" },
  default: { circle: "size-14", icon: "size-7" },
  large: { circle: "size-20", icon: "size-10" },
} as const;

interface IconCircleProps {
  icon: LucideIcon;
  tone?: "primary" | "problem";
  size?: keyof typeof CIRCLE_SIZE;
  pops?: boolean;
}

export function IconCircle({
  icon: Icon,
  tone = "primary",
  size = "default",
  pops = false,
}: IconCircleProps) {
  const reducesMotion = useReducedMotionConfig();
  return (
    <m.span
      animate={{ opacity: 1, scale: 1 }}
      aria-hidden="true"
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full",
        CIRCLE_SIZE[size].circle,
        tone === "primary"
          ? "bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-200"
          : "bg-card text-destructive",
      )}
      initial={pops ? { opacity: 0, scale: reducesMotion ? 1 : 0.8 } : false}
      transition={{ duration: SLOW_SECONDS, ease: EASE_OUT }}
    >
      <Icon className={CIRCLE_SIZE[size].icon} />
    </m.span>
  );
}
