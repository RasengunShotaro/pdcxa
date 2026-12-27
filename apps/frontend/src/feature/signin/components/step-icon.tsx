"use client";

import type { LucideIcon } from "lucide-react";
import { m, useReducedMotionConfig } from "motion/react";

interface StepIconProps {
  icon: LucideIcon;
  pops?: boolean;
}

export function StepIcon({ icon: Icon, pops = false }: StepIconProps) {
  const shouldReduceMotion = useReducedMotionConfig();
  return (
    <m.span
      animate={{ opacity: 1, scale: 1 }}
      aria-hidden="true"
      className="flex size-12 items-center justify-center rounded-full bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-200"
      initial={
        pops ? { opacity: 0, scale: shouldReduceMotion ? 1 : 0.8 } : false
      }
      transition={{ duration: 0.3, ease: [0, 0, 0.2, 1] }}
    >
      <Icon className="size-6" />
    </m.span>
  );
}
