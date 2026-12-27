"use client";

import {
  AnimatePresence,
  m,
  useIsPresent,
  useReducedMotionConfig,
  type Variants,
} from "motion/react";
import {
  type ReactNode,
  type Ref,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { EASE_IN, EASE_OUT, NORMAL_SECONDS } from "./motion-timing";

export type StepDirection = "forward" | "back";

interface StepTransitionProps {
  step: string;
  direction?: StepDirection;
  className?: string;
  children: ReactNode;
}

const SHIFT_PX = 16;

const stepVariants: Variants = {
  enter: (shift: number) => ({ opacity: 0, x: shift }),
  center: {
    opacity: 1,
    x: 0,
    transition: { duration: NORMAL_SECONDS, ease: EASE_OUT },
  },
  exit: (shift: number) => ({
    opacity: 0,
    x: -shift,
    transition: { duration: NORMAL_SECONDS, ease: EASE_IN },
  }),
};

interface StepPanelProps {
  shift: number;
  className?: string;
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

function StepPanel({ shift, className, children, ref }: StepPanelProps) {
  const isPresent = useIsPresent();
  return (
    <m.div
      animate="center"
      aria-hidden={!isPresent}
      className={className}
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
  direction = "forward",
  className,
  children,
}: StepTransitionProps) {
  const reducesMotion = useReducedMotionConfig();
  const distance = reducesMotion ? 0 : SHIFT_PX;
  const shift = direction === "forward" ? distance : -distance;
  const frameRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const shownStepRef = useRef(step);
  const [height, setHeight] = useState<number | "auto">("auto");

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const observer = new ResizeObserver(() => setHeight(content.offsetHeight));
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  const revealFocusedStep = () => {
    if (shownStepRef.current === step) return;
    shownStepRef.current = step;
    const content = contentRef.current;
    if (!content?.contains(document.activeElement)) return;
    content.scrollIntoView({
      behavior: reducesMotion ? "instant" : "smooth",
      block: "nearest",
    });
  };

  const revealWithoutResize = useEffectEvent((shownStep: string) => {
    if (shownStep !== step) return;
    if (contentRef.current?.offsetHeight === frameRef.current?.offsetHeight) {
      revealFocusedStep();
    }
  });

  useEffect(() => {
    const frame = requestAnimationFrame(() => revealWithoutResize(step));
    return () => cancelAnimationFrame(frame);
  }, [step]);

  return (
    <m.div
      animate={{ height }}
      className="-m-2 overflow-clip"
      initial={false}
      onAnimationComplete={revealFocusedStep}
      ref={frameRef}
      transition={{
        duration: reducesMotion ? 0 : NORMAL_SECONDS,
        ease: EASE_OUT,
      }}
    >
      <div className="relative scroll-mb-2 p-2" ref={contentRef}>
        <AnimatePresence custom={shift} initial={false} mode="popLayout">
          <StepPanel className={className} key={step} shift={shift}>
            {children}
          </StepPanel>
        </AnimatePresence>
      </div>
    </m.div>
  );
}
