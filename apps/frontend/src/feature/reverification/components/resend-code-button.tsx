"use client";

import { Loader2, RotateCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { 再送までの残り秒数 } from "../reverification";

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
  const [now, setNow] = useState(() => Date.now());
  const waitSeconds = 再送までの残り秒数({
    送った時刻: sentAt,
    今: Math.max(now, sentAt),
  });
  const isWaiting = waitSeconds > 0;

  useEffect(() => {
    if (!isWaiting) {
      return;
    }
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isWaiting]);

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
