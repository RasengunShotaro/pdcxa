"use client";

import { LogOut, ShieldAlert } from "lucide-react";
import { useEffect, useRef } from "react";
import { FailureAlert } from "@/components/elements/action-feedback";
import { BusyButton } from "@/components/elements/busy-button";
import { GlassSheet } from "@/components/elements/glass-sheet";
import { IconCircle } from "@/components/elements/icon-circle";
import type { ForcedSignOutStatus } from "../forced-sign-out";

interface ForcedSignOutDialogProps {
  status: ForcedSignOutStatus;
  onRetry: () => void;
}

export function ForcedSignOutDialog({
  status,
  onRetry,
}: ForcedSignOutDialogProps) {
  const retryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (status === "failed") {
      retryRef.current?.focus();
    }
  }, [status]);

  return (
    <GlassSheet
      description="本人確認ができなかったため、ログアウトする"
      isClosable={false}
      open={status !== "none"}
      title="ログアウト"
    >
      <div className="grid justify-items-center gap-5 rounded-2xl bg-sheet-group p-5 text-center">
        <IconCircle icon={ShieldAlert} tone="problem" />
        <div className="grid gap-1">
          <h3 className="text-base leading-normal font-bold text-balance text-ink">
            本人確認ができませんでした
          </h3>
          <p className="text-sm leading-relaxed text-balance text-muted-foreground [word-break:auto-phrase]">
            {status === "failed"
              ? "ログアウトして、もう一度ログインしてください。"
              : "安全のため、ログアウトしています。"}
          </p>
        </div>
        {status === "failed" ? (
          <div className="w-full text-left">
            <FailureAlert
              failure={{
                severity: "error",
                message:
                  "ログアウトできませんでした。時間をおいて、もう一度お試しください。",
              }}
            />
          </div>
        ) : null}
        <BusyButton
          busyLabel="ログアウトしています"
          className="w-full"
          icon={LogOut}
          isBusy={status === "signingOut"}
          label="もう一度ログアウトする"
          onClick={onRetry}
          ref={retryRef}
          size="lg"
          type="button"
        />
      </div>
    </GlassSheet>
  );
}
