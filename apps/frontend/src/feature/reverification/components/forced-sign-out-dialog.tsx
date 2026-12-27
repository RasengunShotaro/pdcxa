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

interface StatusText {
  readonly description: string;
  readonly heading: string;
  readonly body: string;
  readonly action: string;
}

const NEEDS_SIGN_OUT: StatusText = {
  description: "本人確認ができなかったため、ログアウトする",
  heading: "本人確認ができませんでした",
  body: "ログアウトして、もう一度ログインしてください。",
  action: "ログアウトする",
};

const SIGNING_OUT: StatusText = {
  ...NEEDS_SIGN_OUT,
  body: "安全のため、ログアウトしています。",
};

const STATUS_TEXT: Readonly<Record<ForcedSignOutStatus, StatusText>> = {
  none: SIGNING_OUT,
  signingOut: SIGNING_OUT,
  needsSignOut: NEEDS_SIGN_OUT,
  failed: { ...NEEDS_SIGN_OUT, action: "もう一度ログアウトする" },
  unconfirmed: {
    description: "ログイン中のアカウントを確認できないため、操作を止めている",
    heading: "ログイン中のアカウントを確認できませんでした",
    body: "インターネットの接続を確認して、ページを再読み込みしてください。それでも確認できない場合は、ログアウトして、もう一度ログインしてください。",
    action: "ログアウトする",
  },
};

export function ForcedSignOutDialog({
  status,
  onRetry,
}: ForcedSignOutDialogProps) {
  const retryRef = useRef<HTMLButtonElement>(null);
  const text = STATUS_TEXT[status];

  useEffect(() => {
    if (status !== "none" && status !== "signingOut") {
      retryRef.current?.focus();
    }
  }, [status]);

  return (
    <GlassSheet
      description={text.description}
      isClosable={false}
      open={status !== "none"}
      title="ログアウト"
    >
      <div className="grid justify-items-center gap-5 rounded-2xl bg-sheet-group p-5 text-center">
        <IconCircle icon={ShieldAlert} tone="problem" />
        <div className="grid gap-1">
          <h3 className="text-base leading-normal font-bold text-balance text-ink">
            {text.heading}
          </h3>
          <p className="text-sm leading-relaxed text-balance text-muted-foreground [word-break:auto-phrase]">
            {text.body}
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
          label={text.action}
          onClick={onRetry}
          ref={retryRef}
          size="lg"
          type="button"
        />
      </div>
    </GlassSheet>
  );
}
