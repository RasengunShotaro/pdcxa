"use client";

import { LogOut, RotateCw, ShieldAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FailureAlert } from "@/components/elements/action-feedback";
import { BusyButton } from "@/components/elements/busy-button";
import { GlassSheet } from "@/components/elements/glass-sheet";
import { IconCircle } from "@/components/elements/icon-circle";
import { InteractionBlocker } from "@/components/elements/interaction-blocker";
import { Button } from "@/components/ui/button";
import { useHasLasted } from "@/hooks/use-has-lasted";
import type { ForcedSignOutStatus } from "../forced-sign-out";

interface ForcedSignOutDialogProps {
  status: ForcedSignOutStatus;
  onRetry: () => void;
  onReload: () => void;
}

interface StatusText {
  readonly title: string;
  readonly description: string;
  readonly heading: string;
  readonly body: string;
  readonly action: string;
  readonly busy: string;
}

type StoppedStatus = Exclude<ForcedSignOutStatus, "none">;

const SLOW_CHECK_MS = 1000;

const NEEDS_SIGN_OUT: StatusText = {
  title: "ログアウト",
  description: "本人確認ができなかったため、ログアウトする",
  heading: "本人確認ができませんでした",
  body: "ログアウトして、もう一度ログインしてください。",
  action: "ログアウトする",
  busy: "ログアウトしています",
};

const SIGNING_OUT: StatusText = {
  ...NEEDS_SIGN_OUT,
  body: "安全のため、ログアウトしています。",
};

const STATUS_TEXT: Readonly<Record<StoppedStatus, StatusText>> = {
  checking: {
    title: "アカウントの確認",
    description: "ログイン中のアカウントを確認している",
    heading: "ログイン中のアカウントを確認しています",
    body: "確認が終わるまで、このままお待ちください。",
    action: "確認する",
    busy: "確認しています",
  },
  signingOut: SIGNING_OUT,
  needsSignOut: NEEDS_SIGN_OUT,
  failed: { ...NEEDS_SIGN_OUT, action: "もう一度ログアウトする" },
  unconfirmed: {
    title: "ログアウト",
    description: "ログイン中のアカウントを確認できないため、操作を止めている",
    heading: "ログイン中のアカウントを確認できませんでした",
    body: "インターネットの接続を確認して、ページを再読み込みしてください。それでも確認できない場合は、ログアウトして、もう一度ログインしてください。",
    action: "ログアウトする",
    busy: "ログアウトしています",
  },
};

export function ForcedSignOutDialog({
  status,
  onRetry,
  onReload,
}: ForcedSignOutDialogProps) {
  const nextActionRef = useRef<HTMLButtonElement>(null);
  const [lastStopped, setLastStopped] = useState<StoppedStatus>("checking");
  const shown = status === "none" ? lastStopped : status;
  if (shown !== lastStopped) {
    setLastStopped(shown);
  }
  const isSlowCheck = useHasLasted({
    isActive: status === "checking",
    ms: SLOW_CHECK_MS,
  });
  const isQuietCheck = status === "checking" && !isSlowCheck;
  const isBusy = shown === "checking" || shown === "signingOut";
  const canReload = shown === "unconfirmed";
  const text = STATUS_TEXT[shown];

  useEffect(() => {
    if (!isBusy && status !== "none") {
      nextActionRef.current?.focus();
    }
  }, [status, isBusy]);

  return (
    <>
      <InteractionBlocker
        label={STATUS_TEXT.checking.heading}
        open={isQuietCheck}
      />
      <GlassSheet
        description={text.description}
        isClosable={false}
        open={status !== "none" && !isQuietCheck}
        title={text.title}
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
          {shown === "failed" ? (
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
          {canReload ? (
            <Button
              className="w-full"
              onClick={onReload}
              ref={nextActionRef}
              size="lg"
              type="button"
            >
              <RotateCw aria-hidden="true" />
              ページを再読み込みする
            </Button>
          ) : null}
          <BusyButton
            busyLabel={text.busy}
            className="w-full"
            icon={LogOut}
            isBusy={isBusy}
            label={text.action}
            onClick={onRetry}
            ref={canReload ? undefined : nextActionRef}
            size="lg"
            type="button"
            variant={canReload ? "outline" : "default"}
          />
        </div>
      </GlassSheet>
    </>
  );
}
