"use client";

import { CircleCheck, Fingerprint, Loader2, TriangleAlert } from "lucide-react";
import { m } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { GlassSheet } from "@/components/elements/glass-sheet";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { AddPasskeyResult } from "../add-passkey";
import { IconCircle } from "./icon-circle";
import { StepSwitch } from "./step-switch";

interface PasskeyPromptProps {
  open: boolean;
  onAdd: () => Promise<AddPasskeyResult>;
  onClose: () => void;
  onPostpone: () => void;
}

type ErrorReason = "alreadyRegistered" | "notFresh" | "unknown";

type AskState =
  | { status: "idle" }
  | { status: "adding" }
  | { status: "cancelled" }
  | { status: "error"; reason: ErrorReason };

type PromptState = AskState | { status: "added" };

const EASE_OUT = [0, 0, 0.2, 1] as const;

const ERROR_MESSAGE: Record<ErrorReason, string> = {
  alreadyRegistered:
    "この端末には、既にパスキーがあります。追加しなくても、パスキーでログインできます。",
  notFresh:
    "ログインから時間がたったため、追加できませんでした。プロフィール画面から追加してください。",
  unknown: "パスキーを追加できませんでした。時間をおいて再試行してください。",
};

const ERROR_TOAST: Record<ErrorReason, string> = {
  alreadyRegistered: "この端末には、既にパスキーがあります",
  notFresh: "ログインから時間がたったため、追加できませんでした",
  unknown: "パスキーを追加できませんでした",
};

const canAddAgain = (state: AskState): boolean =>
  state.status !== "error" || state.reason === "unknown";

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
          次回から、指紋や顔、画面ロックでログインできます。
        </p>
      </div>
      {state.status === "error" ? (
        <m.div
          animate={{ opacity: 1 }}
          className="w-full text-left"
          initial={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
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
          ? "パスキーは追加していません。もう一度追加するか、「あとで」を選べます。"
          : null}
      </p>
      <div className="grid w-full gap-2">
        {canAddAgain(state) ? (
          <>
            <Button
              className="w-full"
              disabled={isAdding}
              onClick={onAdd}
              size="lg"
              type="button"
            >
              {isAdding ? (
                <Loader2 aria-hidden="true" className="animate-spin" />
              ) : (
                <Fingerprint aria-hidden="true" />
              )}
              {isAdding ? "追加しています" : "パスキーを追加"}
            </Button>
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
      <m.div
        animate={{ opacity: 1, scale: 1 }}
        initial={{ opacity: 0, scale: 0.8 }}
        transition={{ duration: 0.3, ease: EASE_OUT }}
      >
        <IconCircle icon={CircleCheck} />
      </m.div>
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
      description="次回から、指紋や顔、画面ロックでログインできるようにする"
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          dismiss();
        }
      }}
      open={open}
      title="パスキー"
    >
      <div className="rounded-2xl bg-sheet-group p-5">
        <StepSwitch step={state.status === "added" ? "added" : "ask"}>
          {state.status === "added" ? (
            <AddedStep onClose={onClose} />
          ) : (
            <AskStep onAdd={handleAdd} onPostpone={onPostpone} state={state} />
          )}
        </StepSwitch>
      </div>
    </GlassSheet>
  );
}
