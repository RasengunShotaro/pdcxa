"use client";

import {
  AnimatePresence,
  m,
  useIsPresent,
  useReducedMotionConfig,
  type Variants,
} from "motion/react";
import { type ReactNode, type Ref, useEffect, useRef, useState } from "react";

export type StepDirection = "forward" | "back";

interface StepTransitionProps {
  step: string;
  direction: StepDirection;
  children: ReactNode;
}

const DURATION = 0.2;
const SHIFT = 16;
const easeOut = [0, 0, 0.2, 1] as const;
const easeIn = [0.4, 0, 1, 1] as const;

const shiftFor = (direction: StepDirection): number =>
  direction === "forward" ? SHIFT : -SHIFT;

const stepVariants: Variants = {
  enter: (shift: number) => ({ opacity: 0, x: shift }),
  center: {
    opacity: 1,
    x: 0,
    transition: { duration: DURATION, ease: easeOut },
  },
  exit: (shift: number) => ({
    opacity: 0,
    x: -shift,
    transition: { duration: DURATION, ease: easeIn },
  }),
};

interface StepPanelProps {
  shift: number;
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

function StepPanel({ shift, children, ref }: StepPanelProps) {
  const isPresent = useIsPresent();
  return (
    <m.div
      animate="center"
      aria-hidden={!isPresent}
      className="grid grid-cols-1 gap-4"
      custom={shift}
      exit="exit"
      inert={!isPresent}
      initial="enter"
      ref={ref}
      variants={stepVariants}
    >
      {children}
    </m.div>
  );
}

export function StepTransition({
  step,
  direction,
  children,
}: StepTransitionProps) {
  const shouldReduceMotion = useReducedMotionConfig();
  const shift = shouldReduceMotion ? 0 : shiftFor(direction);
  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const observer = new ResizeObserver(() => setHeight(content.offsetHeight));
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <m.div
      animate={{ height }}
      className="-m-2 overflow-clip"
      initial={false}
      transition={{ duration: DURATION, ease: easeOut }}
    >
      <div className="relative p-2" ref={contentRef}>
        <AnimatePresence custom={shift} initial={false} mode="popLayout">
          <StepPanel key={step} shift={shift}>
            {children}
          </StepPanel>
        </AnimatePresence>
      </div>
    </m.div>
  );
}
