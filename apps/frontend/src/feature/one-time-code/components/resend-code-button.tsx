"use client";

import { RotateCw } from "lucide-react";
import { BusyButton } from "@/components/elements/busy-button";
import { useResendWait } from "@/lib/auth/use-resend-wait";
import { cn } from "@/lib/utils";

interface ResendCodeButtonProps {
  sentAt: number;
  isResending: boolean;
  disabled: boolean;
  size?: "default" | "sm";
  className?: string;
  onResend: () => void;
}

export function ResendCodeButton({
  sentAt,
  isResending,
  disabled,
  size = "sm",
  className,
  onResend,
}: ResendCodeButtonProps) {
  const waitSeconds = useResendWait(sentAt);
  const isWaiting = waitSeconds > 0;

  return (
    <BusyButton
      busyLabel="送信しています"
      className={cn("tabular-nums", className)}
      disabled={disabled || isWaiting}
      icon={RotateCw}
      isBusy={isResending}
      label={isWaiting ? `再送する（あと${waitSeconds}秒）` : "再送する"}
      onClick={onResend}
      size={size}
      type="button"
      variant="ghost"
    />
  );
}
