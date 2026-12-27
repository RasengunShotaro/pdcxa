"use client";

import { AnimatePresence, m, useReducedMotionConfig } from "motion/react";
import { type ReactNode, useState } from "react";

interface StepSwitchProps {
  step: string;
  children: ReactNode;
}

const EASE_OUT = [0, 0, 0.2, 1] as const;
const EASE_IN = [0.4, 0, 1, 1] as const;
const STEP_SECONDS = 0.2;
const STEP_OFFSET_PX = 16;

export function StepSwitch({ step, children }: StepSwitchProps) {
  const [height, setHeight] = useState<number | "auto">("auto");
  const isReduced = useReducedMotionConfig();
  const offset = isReduced ? 0 : STEP_OFFSET_PX;

  const measure = (element: HTMLDivElement) => {
    const observer = new ResizeObserver(() => setHeight(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  };

  return (
    <m.div
      animate={{ height }}
      className="-m-1 overflow-hidden"
      initial={false}
      transition={{ duration: isReduced ? 0 : STEP_SECONDS, ease: EASE_OUT }}
    >
      <div className="relative p-1" ref={measure}>
        <AnimatePresence initial={false} mode="popLayout">
          <m.div
            animate={{ opacity: 1, x: 0 }}
            exit={{
              opacity: 0,
              x: -offset,
              pointerEvents: "none",
              transition: { duration: STEP_SECONDS, ease: EASE_IN },
            }}
            initial={{ opacity: 0, x: offset }}
            key={step}
            transition={{ duration: STEP_SECONDS, ease: EASE_OUT }}
          >
            {children}
          </m.div>
        </AnimatePresence>
      </div>
    </m.div>
  );
}
