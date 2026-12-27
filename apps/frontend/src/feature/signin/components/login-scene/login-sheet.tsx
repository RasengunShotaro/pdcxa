import type { LucideIcon } from "lucide-react";
import { type ReactNode, useId } from "react";
import { IconCircle } from "@/components/elements/icon-circle";
import { LiquidGlass } from "@/components/elements/liquid-glass/liquid-glass";
import {
  type StepDirection,
  StepTransition,
} from "@/components/elements/step-transition";
import { cn } from "@/lib/utils";
import styles from "./login-scene.module.css";
import { WelcomeMark } from "./welcome-mark";

interface LoginSheetProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  popsIcon?: boolean;
  hidesIconOnPhone?: boolean;
  isWelcome?: boolean;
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
  hidesIconOnPhone = false,
  isWelcome = false,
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
        <StepTransition
          className="grid grid-cols-1 gap-4"
          direction={direction}
          step={step}
        >
          <header
            className={cn(
              "grid gap-1 px-1 pt-1",
              isWelcome && "gap-2 pt-6 pb-2 text-center",
            )}
          >
            {icon ? (
              <div className={cn("pb-2", hidesIconOnPhone && "max-sm:hidden")}>
                {isWelcome ? (
                  <WelcomeMark icon={icon} />
                ) : (
                  <IconCircle icon={icon} pops={popsIcon} />
                )}
              </div>
            ) : null}
            <h1
              className={cn("font-medium", isWelcome ? "text-2xl" : "text-xl")}
              id={titleId}
            >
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
