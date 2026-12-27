"use client";

import {
  Check,
  KeyRound,
  Laptop,
  type LucideIcon,
  Pencil,
  Smartphone,
  Trash2,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { BusyButton } from "@/feature/reverification/components/busy-button";
import { StepTransition } from "@/feature/reverification/components/step-transition";
import type { Passkey } from "../hooks/use-passkeys";
import {
  type DeviceKind,
  端末の種類を見分ける,
} from "./passkey-section-device";
import { PasskeySectionNameForm } from "./passkey-section-name-form";

export type RowMode = "view" | "renaming" | "deleting";

interface PasskeySectionRowProps {
  passkey: Passkey;
  isLast: boolean;
  mode: RowMode;
  isLocked: boolean;
  feedback: ReactNode;
  onModeChange: (mode: RowMode) => void;
  onRename: (name: string) => Promise<void>;
  onDelete: () => Promise<void>;
}

const DEVICE_ICON: Record<DeviceKind, LucideIcon> = {
  phone: Smartphone,
  computer: Laptop,
  unknown: KeyRound,
};

const dateFormat = new Intl.DateTimeFormat("ja-JP", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

interface DeleteConfirmationProps {
  displayName: string;
  isLast: boolean;
  feedback: ReactNode;
  onDelete: () => Promise<void>;
  onCancel: () => void;
}

function DeleteConfirmation({
  displayName,
  isLast,
  feedback,
  onDelete,
  onCancel,
}: DeleteConfirmationProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const headingRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p
          className="text-base leading-normal font-medium break-words outline-none"
          ref={headingRef}
          tabIndex={-1}
        >
          「{displayName}」を削除しますか？
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {isLast
            ? "最後のパスキーです。削除しても、メールのコードでログインできます"
            : "このパスキーでは、ログインできなくなります"}
        </p>
      </div>
      {feedback}
      <div className="flex flex-wrap justify-end gap-3">
        <Button
          disabled={isDeleting}
          onClick={onCancel}
          type="button"
          variant="ghost"
        >
          やめる
        </Button>
        <BusyButton
          busyLabel="削除しています"
          icon={Trash2}
          isBusy={isDeleting}
          label="削除する"
          onClick={handleDelete}
          type="button"
          variant="destructive"
        />
      </div>
    </div>
  );
}

export function PasskeySectionRow({
  passkey,
  isLast,
  mode,
  isLocked,
  feedback,
  onModeChange,
  onRename,
  onDelete,
}: PasskeySectionRowProps) {
  const [lastEditMode, setLastEditMode] = useState<RowMode>("view");
  const renameRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const displayName = passkey.name ?? "名前のないパスキー";
  const DeviceIcon = DEVICE_ICON[端末の種類を見分ける(passkey.name)];

  if (mode !== "view" && mode !== lastEditMode) {
    setLastEditMode(mode);
  }

  useEffect(() => {
    if (mode !== "view") {
      return;
    }
    if (lastEditMode === "renaming") {
      renameRef.current?.focus();
    }
    if (lastEditMode === "deleting") {
      deleteRef.current?.focus();
    }
  }, [mode, lastEditMode]);

  return (
    <StepTransition
      direction={mode === "view" ? "back" : "forward"}
      stepKey={mode}
    >
      <div className="py-3">
        {mode === "renaming" ? (
          <PasskeySectionNameForm
            busyLabel="保存しています"
            defaultName={passkey.name ?? ""}
            feedback={feedback}
            onCancel={() => onModeChange("view")}
            onSubmit={onRename}
            submitIcon={Check}
            submitLabel="保存する"
          />
        ) : null}
        {mode === "deleting" ? (
          <DeleteConfirmation
            displayName={displayName}
            feedback={feedback}
            isLast={isLast}
            onCancel={() => onModeChange("view")}
            onDelete={onDelete}
          />
        ) : null}
        {mode === "view" ? (
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-ink"
            >
              <DeviceIcon className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-base leading-normal font-medium break-words">
                {displayName}
              </p>
              <p className="text-sm leading-normal text-muted-foreground">
                {passkey.createdAt
                  ? `${dateFormat.format(passkey.createdAt)} に登録`
                  : "登録日は不明"}
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              <Button
                aria-label={`「${displayName}」の名前を変更`}
                disabled={isLocked}
                onClick={() => onModeChange("renaming")}
                ref={renameRef}
                size="icon"
                type="button"
                variant="ghost"
              >
                <Pencil />
              </Button>
              <Button
                aria-label={`「${displayName}」を削除`}
                disabled={isLocked}
                onClick={() => onModeChange("deleting")}
                ref={deleteRef}
                size="icon"
                type="button"
                variant="ghost"
              >
                <Trash2 />
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </StepTransition>
  );
}
