"use client";

import { Loader2, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useResendWait } from "@/lib/auth/use-resend-wait";

interface ResendCodeButtonProps {
  sentAt: number;
  isResending: boolean;
  disabled: boolean;
  onResend: () => void;
}

export function ResendCodeButton({
  sentAt,
  isResending,
  disabled,
  onResend,
}: ResendCodeButtonProps) {
  const waitSeconds = useResendWait(sentAt);
  const isWaiting = waitSeconds > 0;

  return (
    <Button
      className="ml-auto tabular-nums"
      disabled={disabled || isWaiting}
      onClick={onResend}
      size="sm"
      type="button"
      variant="ghost"
    >
      {isResending ? <Loader2 className="animate-spin" /> : <RotateCw />}
      {isWaiting ? `再送する（あと${waitSeconds}秒）` : "再送する"}
    </Button>
  );
}
