"use client";

import {
  AnimatePresence,
  m,
  useReducedMotionConfig,
  type Variants,
} from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { EASE_IN, EASE_OUT, NORMAL_SECONDS } from "./motion-timing";

export type StepDirection = "forward" | "back";

interface StepTransitionProps {
  stepKey: string;
  direction: StepDirection;
  children: ReactNode;
}

const OFFSET_PX = 16;

interface Travel {
  readonly direction: StepDirection;
  readonly offset: number;
}

const variants: Variants = {
  enter: ({ direction, offset }: Travel) => ({
    x: direction === "forward" ? offset : -offset,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: { duration: NORMAL_SECONDS, ease: EASE_OUT },
  },
  exit: ({ direction, offset }: Travel) => ({
    x: direction === "forward" ? -offset : offset,
    opacity: 0,
    transition: { duration: NORMAL_SECONDS, ease: EASE_IN },
  }),
};

export function StepTransition({
  stepKey,
  direction,
  children,
}: StepTransitionProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  const reducesMotion = useReducedMotionConfig();
  const travel: Travel = { direction, offset: reducesMotion ? 0 : OFFSET_PX };

  useEffect(() => {
    const content = contentRef.current;
    if (!content) {
      return;
    }
    const observer = new ResizeObserver(() => setHeight(content.offsetHeight));
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <m.div
      animate={{ height }}
      className="-m-1 overflow-hidden"
      initial={false}
      transition={{
        duration: reducesMotion ? 0 : NORMAL_SECONDS,
        ease: EASE_OUT,
      }}
    >
      <div className="relative p-1" ref={contentRef}>
        <AnimatePresence custom={travel} initial={false} mode="popLayout">
          <m.div
            animate="center"
            custom={travel}
            exit="exit"
            initial="enter"
            key={stepKey}
            variants={variants}
          >
            {children}
          </m.div>
        </AnimatePresence>
      </div>
    </m.div>
  );
}
