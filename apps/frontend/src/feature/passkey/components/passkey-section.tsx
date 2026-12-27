"use client";

import { Fingerprint, Plus, RotateCw } from "lucide-react";
import { AnimatePresence, m, useReducedMotionConfig } from "motion/react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ActionFeedback,
  type ActionFeedbackState,
} from "@/feature/reverification/components/action-feedback";
import { IconBadge } from "@/feature/reverification/components/icon-badge";
import {
  EASE_IN,
  EASE_OUT,
  NORMAL_SECONDS,
} from "@/feature/reverification/components/motion-timing";
import { StepTransition } from "@/feature/reverification/components/step-transition";
import type { AddPasskeyResult } from "../add-passkey";
import type {
  ChangePasskeyResult,
  PasskeyList,
  RenamePasskeyInput,
} from "../hooks/use-passkeys";
import { PasskeySectionNameForm } from "./passkey-section-name-form";
import { PasskeySectionRow, type RowMode } from "./passkey-section-row";

type ReverificationStopped = { ok: false; reason: "reverificationStopped" };

export type AddPasskeyOutcome = AddPasskeyResult | ReverificationStopped;
export type ChangePasskeyOutcome = ChangePasskeyResult | ReverificationStopped;

export interface PasskeySectionProps {
  list: PasskeyList;
  isSupported: boolean;
  createDefaultName: () => string;
  onAdd: (name: string) => Promise<AddPasskeyOutcome>;
  onRename: (input: RenamePasskeyInput) => Promise<ChangePasskeyOutcome>;
  onDelete: (id: string) => Promise<ChangePasskeyOutcome>;
  onReload: () => void;
}

type FailureReason = Extract<
  AddPasskeyOutcome | ChangePasskeyOutcome,
  { ok: false }
>["reason"];

type Mode =
  | { kind: "idle" }
  | { kind: "adding"; defaultName: string }
  | { kind: "renaming" | "deleting"; id: string };

interface ChangeInput {
  readonly run: () => Promise<AddPasskeyOutcome | ChangePasskeyOutcome>;
  readonly successMessage: string;
  readonly unknownMessage: string;
}

const STOPPED_MESSAGE =
  "本人確認が完了しなかったため、パスキーは変更していません";

const FAILURE_MESSAGE: Record<
  Exclude<FailureReason, "unknown" | "reverificationStopped">,
  string
> = {
  cancelled: "パスキーを追加できませんでした。もう一度お試しください。",
  alreadyRegistered: "この端末のパスキーは、既に登録されています。",
  notFresh: "本人確認の期限が切れました。もう一度お試しください。",
  offline:
    "通信できませんでした。インターネットの接続を確認して、もう一度お試しください。",
};

export function PasskeySection({
  list,
  isSupported,
  createDefaultName,
  onAdd,
  onRename,
  onDelete,
  onReload,
}: PasskeySectionProps) {
  const [mode, setMode] = useState<Mode>({ kind: "idle" });
  const [feedback, setFeedback] = useState<ActionFeedbackState>({
    kind: "none",
  });
  const [isChanging, setIsChanging] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);
  const reducesMotion = useReducedMotionConfig();
  const rowDuration = reducesMotion ? 0 : NORMAL_SECONDS;

  const changeMode = (next: Mode) => {
    setFeedback({ kind: "none" });
    setMode(next);
  };

  const showFailure = (input: {
    reason: FailureReason;
    unknownMessage: string;
  }) => {
    if (input.reason === "reverificationStopped") {
      setFeedback({ kind: "status", message: STOPPED_MESSAGE });
      toast.message(STOPPED_MESSAGE);
      return;
    }
    const message =
      input.reason === "unknown"
        ? input.unknownMessage
        : FAILURE_MESSAGE[input.reason];
    const isRetryable =
      input.reason === "offline" || input.reason === "cancelled";
    setFeedback({ kind: isRetryable ? "warning" : "error", message });
    if (isRetryable) {
      toast.warning(message);
      return;
    }
    toast.error(message);
  };

  const change = async ({
    run,
    successMessage,
    unknownMessage,
  }: ChangeInput) => {
    setFeedback({ kind: "none" });
    setIsChanging(true);
    try {
      const result = await run();
      if (!result.ok) {
        showFailure({ reason: result.reason, unknownMessage });
        return;
      }
      setMode({ kind: "idle" });
      setFeedback({ kind: "success", message: successMessage });
      toast.success(successMessage);
      sectionRef.current?.focus();
    } finally {
      setIsChanging(false);
    }
  };

  if (list.status === "loading") {
    return (
      <output aria-label="パスキーを読み込み中" className="block space-y-3">
        <Skeleton className="h-14" />
        <Skeleton className="h-14" />
      </output>
    );
  }

  if (list.status === "error") {
    return (
      <div className="space-y-3">
        <ActionFeedback
          feedback={{
            kind: "error",
            message:
              "パスキーを読み込めませんでした。時間をおいて再試行してください。",
          }}
        />
        <div className="flex justify-end">
          <Button onClick={onReload} type="button" variant="outline">
            <RotateCw />
            再試行
          </Button>
        </div>
      </div>
    );
  }

  const { passkeys } = list;
  const feedbackSlot = <ActionFeedback feedback={feedback} />;

  const rowModeOf = (id: string): RowMode =>
    (mode.kind === "renaming" || mode.kind === "deleting") && mode.id === id
      ? mode.kind
      : "view";

  const addButton = (
    <Button
      disabled={!isSupported || isChanging}
      onClick={() =>
        changeMode({ kind: "adding", defaultName: createDefaultName() })
      }
      type="button"
      variant={passkeys.length === 0 ? "default" : "outline"}
    >
      <Plus />
      この端末にパスキーを追加
    </Button>
  );

  const unsupportedNote = isSupported ? null : (
    <p className="text-sm leading-relaxed text-muted-foreground">
      このブラウザはパスキーに対応していないため、追加できません
    </p>
  );

  return (
    <div className="space-y-4 outline-none" ref={sectionRef} tabIndex={-1}>
      {passkeys.length > 0 ? (
        <p className="text-sm leading-relaxed text-muted-foreground">
          指紋や顔、画面ロックでログインできます
        </p>
      ) : null}
      <ul className="divide-y divide-line empty:hidden">
        <AnimatePresence initial={false}>
          {passkeys.map((passkey) => (
            <m.li
              animate={{ height: "auto", opacity: 1 }}
              className="overflow-hidden"
              exit={{
                height: 0,
                opacity: 0,
                transition: { duration: rowDuration, ease: EASE_IN },
              }}
              initial={{ height: 0, opacity: 0 }}
              key={passkey.id}
              transition={{ duration: rowDuration, ease: EASE_OUT }}
            >
              <PasskeySectionRow
                feedback={feedbackSlot}
                isLast={passkeys.length === 1}
                isLocked={isChanging}
                mode={rowModeOf(passkey.id)}
                onDelete={() =>
                  change({
                    run: () => onDelete(passkey.id),
                    successMessage: "パスキーを削除しました",
                    unknownMessage:
                      "パスキーの削除に失敗しました。時間をおいて再試行してください。",
                  })
                }
                onModeChange={(next) =>
                  changeMode(
                    next === "view"
                      ? { kind: "idle" }
                      : { kind: next, id: passkey.id },
                  )
                }
                onRename={(name) =>
                  change({
                    run: () => onRename({ id: passkey.id, name }),
                    successMessage: "パスキーの名前を変更しました",
                    unknownMessage:
                      "パスキーの名前の変更に失敗しました。時間をおいて再試行してください。",
                  })
                }
                passkey={passkey}
              />
            </m.li>
          ))}
        </AnimatePresence>
      </ul>

      {mode.kind === "idle" ? feedbackSlot : null}

      <StepTransition
        direction={mode.kind === "adding" ? "forward" : "back"}
        stepKey={mode.kind === "adding" ? "adding" : "closed"}
      >
        {mode.kind === "adding" ? (
          <div className="space-y-5 rounded-xl border border-line p-4">
            <div className="flex items-center gap-4">
              <IconBadge icon={Fingerprint} />
              <div className="min-w-0 space-y-1">
                <h3 className="text-base leading-normal font-bold">
                  この端末にパスキーを追加
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  指紋や顔、画面ロックでログインできるようになります
                </p>
              </div>
            </div>
            <PasskeySectionNameForm
              busyLabel="追加しています"
              defaultName={mode.defaultName}
              feedback={feedbackSlot}
              onCancel={() => changeMode({ kind: "idle" })}
              onSubmit={(name) =>
                change({
                  run: () => onAdd(name),
                  successMessage: "パスキーを追加しました",
                  unknownMessage:
                    "パスキーの追加に失敗しました。時間をおいて再試行してください。",
                })
              }
              submitIcon={Plus}
              submitLabel="追加する"
            />
          </div>
        ) : passkeys.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-2 text-center">
            <IconBadge icon={Fingerprint} />
            <div className="space-y-1">
              <h3 className="text-base leading-normal font-bold">
                パスキーはまだありません
              </h3>
              <p className="text-sm leading-relaxed text-balance text-muted-foreground">
                追加すると、指紋や顔、画面ロックでログインできます
              </p>
            </div>
            {addButton}
            {unsupportedNote}
          </div>
        ) : (
          <div className="flex flex-col items-end gap-2">
            {addButton}
            {unsupportedNote}
          </div>
        )}
      </StepTransition>
    </div>
  );
}
