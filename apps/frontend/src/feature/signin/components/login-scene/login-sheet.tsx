import type { LucideIcon } from "lucide-react";
import { type ReactNode, useId } from "react";
import { LiquidGlass } from "@/components/elements/liquid-glass/liquid-glass";
import { cn } from "@/lib/utils";
import { StepIcon } from "../step-icon";
import { type StepDirection, StepTransition } from "../step-transition";
import styles from "./login-scene.module.css";

interface LoginSheetProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  popsIcon?: boolean;
  step?: string;
  direction?: StepDirection;
  children: ReactNode;
  footer?: ReactNode;
}

export function LoginSheet({
  title,
  description,
  icon,
  popsIcon = false,
  step = "single",
  direction = "forward",
  children,
  footer,
}: LoginSheetProps) {
  const titleId = `${useId()}-${step}`;
  return (
    <section
      aria-labelledby={titleId}
      className={cn(styles.sheet, "isolate w-full max-w-sm text-foreground")}
      data-login-sheet=""
    >
      <LiquidGlass
        bezel={30}
        blur={2.5}
        radius={28}
        strength={96}
        tone="clear"
      />
      <div aria-hidden="true" className={styles.scrim} data-login-scrim="" />
      <div className="flow-root" data-login-content="">
        <StepTransition direction={direction} step={step}>
          <header className="grid gap-1 px-1 pt-1">
            {icon ? (
              <div className="pb-2">
                <StepIcon icon={icon} pops={popsIcon} />
              </div>
            ) : null}
            <h1 className="text-xl font-medium" id={titleId}>
              {title}
            </h1>
            {description ? (
              <p className="text-sm text-balance [word-break:auto-phrase]">
                {description}
              </p>
            ) : null}
          </header>
          {children}
          {footer}
        </StepTransition>
      </div>
    </section>
  );
}
