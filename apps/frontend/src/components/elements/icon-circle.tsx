"use client";

import type { LucideIcon } from "lucide-react";
import { m, useReducedMotionConfig } from "motion/react";
import { cn } from "@/lib/utils";
import { EASE_OUT, SLOW_SECONDS } from "./motion-timing";

interface IconCircleProps {
  icon: LucideIcon;
  tone?: "primary" | "problem";
  size?: "default" | "small";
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
        size === "default" ? "size-14" : "size-10",
        tone === "primary"
          ? "bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-200"
          : "bg-card text-destructive",
      )}
      initial={pops ? { opacity: 0, scale: reducesMotion ? 1 : 0.8 } : false}
      transition={{ duration: SLOW_SECONDS, ease: EASE_OUT }}
    >
      <Icon className={size === "default" ? "size-7" : "size-5"} />
    </m.span>
  );
}
