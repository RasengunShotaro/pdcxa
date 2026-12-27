"use client";

import { CircleCheck, Fingerprint, TriangleAlert } from "lucide-react";
import { m } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { BusyButton } from "@/components/elements/busy-button";
import { GlassSheet } from "@/components/elements/glass-sheet";
import { IconCircle } from "@/components/elements/icon-circle";
import { EASE_OUT, NORMAL_SECONDS } from "@/components/elements/motion-timing";
import { StepTransition } from "@/components/elements/step-transition";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { AddPasskeyResult } from "../add-passkey";

interface PasskeyPromptProps {
  open: boolean;
  onAdd: () => Promise<AddPasskeyResult>;
  onClose: () => void;
  onPostpone: () => void;
}

type ErrorReason = "alreadyRegistered" | "notFresh" | "offline" | "unknown";

type AskState =
  | { status: "idle" }
  | { status: "adding" }
  | { status: "cancelled" }
  | { status: "error"; reason: ErrorReason };

type PromptState = AskState | { status: "added" };

const ERROR_MESSAGE: Record<ErrorReason, string> = {
  alreadyRegistered:
    "この端末には、既にパスキーがあります。追加しなくても、パスキーでログインできます。",
  notFresh:
    "ログインから時間がたったため、追加できませんでした。プロフィール画面から追加してください。",
  offline:
    "通信できませんでした。インターネットの接続を確認して、もう一度お試しください。",
  unknown: "パスキーを追加できませんでした。時間をおいて再試行してください。",
};

const ERROR_TOAST: Record<ErrorReason, string> = {
  alreadyRegistered: "この端末には、既にパスキーがあります",
  notFresh: "ログインから時間がたったため、追加できませんでした",
  offline: "通信できませんでした",
  unknown: "パスキーを追加できませんでした",
};

const canAddAgain = (state: AskState): boolean =>
  state.status !== "error" ||
  state.reason === "offline" ||
  state.reason === "unknown";

interface AskStepProps {
  state: AskState;
  onAdd: () => void;
  onPostpone: () => void;
}

function AskStep({ state, onAdd, onPostpone }: AskStepProps) {
  const isAdding = state.status === "adding";
  return (
    <div className="grid justify-items-center gap-4 text-center">
      <IconCircle icon={Fingerprint} />
      <div className="grid gap-1">
        <h3 className="text-lg font-bold text-ink">この端末にパスキーを追加</h3>
        <p className="text-[0.875rem] leading-[1.7] text-ink-3 text-balance [word-break:auto-phrase]">
          次回から、指紋・顔認証・PINなどでログインできます。
        </p>
      </div>
      {state.status === "error" ? (
        <m.div
          animate={{ opacity: 1 }}
          className="w-full text-left"
          initial={{ opacity: 0 }}
          transition={{ duration: NORMAL_SECONDS, ease: EASE_OUT }}
        >
          <Alert
            variant={
              state.reason === "alreadyRegistered" ? "default" : "destructive"
            }
          >
            {state.reason === "alreadyRegistered" ? (
              <CircleCheck />
            ) : (
              <TriangleAlert />
            )}
            <AlertDescription>{ERROR_MESSAGE[state.reason]}</AlertDescription>
          </Alert>
        </m.div>
      ) : null}
      <p
        aria-live="polite"
        className="text-[0.875rem] leading-[1.7] text-ink text-balance [word-break:auto-phrase] empty:sr-only"
        role="status"
      >
        {state.status === "cancelled"
          ? "パスキーの追加がキャンセルされました。もう一度お試しいただくか、「あとで」を選んでください。"
          : null}
      </p>
      <div className="grid w-full gap-2">
        {canAddAgain(state) ? (
          <>
            <BusyButton
              busyLabel="追加しています"
              className="w-full"
              icon={Fingerprint}
              isBusy={isAdding}
              label="パスキーを追加"
              onClick={onAdd}
              size="lg"
              type="button"
            />
            <Button
              className="w-full"
              onClick={onPostpone}
              size="lg"
              type="button"
              variant="ghost"
            >
              あとで
            </Button>
          </>
        ) : (
          <Button
            className="w-full"
            onClick={onPostpone}
            size="lg"
            type="button"
          >
            閉じる
          </Button>
        )}
      </div>
    </div>
  );
}

interface AddedStepProps {
  onClose: () => void;
}

function AddedStep({ onClose }: AddedStepProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="grid justify-items-center gap-4 text-center">
      <IconCircle icon={CircleCheck} pops />
      <div className="grid gap-1" role="status">
        <h3
          className="text-lg font-bold text-ink outline-none"
          ref={headingRef}
          tabIndex={-1}
        >
          パスキーを追加しました
        </h3>
        <p className="text-[0.875rem] leading-[1.7] text-ink-3 text-balance [word-break:auto-phrase]">
          次回から、この端末ではパスキーでログインできます。
        </p>
      </div>
      <Button className="w-full" onClick={onClose} size="lg" type="button">
        閉じる
      </Button>
    </div>
  );
}

export function PasskeyPrompt({
  open,
  onAdd,
  onClose,
  onPostpone,
}: PasskeyPromptProps) {
  const [state, setState] = useState<PromptState>({ status: "idle" });

  const handleAdd = async () => {
    setState({ status: "adding" });
    const result = await onAdd();
    if (result.ok) {
      setState({ status: "added" });
      return;
    }
    if (result.reason === "cancelled") {
      setState({ status: "cancelled" });
      return;
    }
    setState({ status: "error", reason: result.reason });
    if (result.reason === "alreadyRegistered") {
      toast.message(ERROR_TOAST.alreadyRegistered);
      return;
    }
    toast.error(ERROR_TOAST[result.reason]);
  };

  const dismiss = state.status === "added" ? onClose : onPostpone;

  return (
    <GlassSheet
      description="次回から、指紋・顔認証・PINなどでログインできるようにする"
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          dismiss();
        }
      }}
      open={open}
      title="パスキー"
    >
      <div className="rounded-2xl bg-sheet-group p-5">
        <StepTransition step={state.status === "added" ? "added" : "ask"}>
          {state.status === "added" ? (
            <AddedStep onClose={onClose} />
          ) : (
            <AskStep onAdd={handleAdd} onPostpone={onPostpone} state={state} />
          )}
        </StepTransition>
      </div>
    </GlassSheet>
  );
}
