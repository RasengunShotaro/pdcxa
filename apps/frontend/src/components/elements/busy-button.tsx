import { Loader2, type LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BusyButtonProps
  extends Omit<ComponentProps<typeof Button>, "children" | "asChild"> {
  icon: LucideIcon;
  label: string;
  busyLabel: string;
  isBusy: boolean;
}

const LAYER_CLASS =
  "col-start-1 row-start-1 inline-flex items-center justify-center gap-2";

export function BusyButton({
  icon: Icon,
  label,
  busyLabel,
  isBusy,
  disabled,
  ...props
}: BusyButtonProps) {
  return (
    <Button aria-busy={isBusy} disabled={disabled || isBusy} {...props}>
      <span className="grid">
        <span className={cn(LAYER_CLASS, isBusy && "invisible")}>
          <Icon aria-hidden="true" />
          {label}
        </span>
        <span className={cn(LAYER_CLASS, !isBusy && "invisible")}>
          <Loader2
            aria-hidden="true"
            className={isBusy ? "animate-spin" : undefined}
          />
          {busyLabel}
        </span>
      </span>
    </Button>
  );
}
