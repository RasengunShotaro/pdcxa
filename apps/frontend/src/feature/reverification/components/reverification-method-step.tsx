"use client";

import { Fingerprint, MailCheck, ShieldCheck } from "lucide-react";
import {
  ActionFeedback,
  type ActionFeedbackState,
} from "@/components/elements/action-feedback";
import { BusyButton } from "@/components/elements/busy-button";
import { IconCircle } from "@/components/elements/icon-circle";

export type BusyWith = "passkey" | "sendCode" | "code";

const REASON_MESSAGE = "変更を続けるには、本人確認が必要です";

interface ReverificationMethodStepProps {
  email: string | null;
  isPasskeyAvailable: boolean;
  busyWith: BusyWith | null;
  feedback: ActionFeedbackState;
  onVerifyWithPasskey: () => void;
  onSendCode: (email: string) => void;
}

export function ReverificationMethodStep({
  email,
  isPasskeyAvailable,
  busyWith,
  feedback,
  onVerifyWithPasskey,
  onSendCode,
}: ReverificationMethodStepProps) {
  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <IconCircle icon={ShieldCheck} />
      <div className="space-y-1">
        <h3 className="text-base leading-normal font-bold text-balance text-ink">
          {REASON_MESSAGE}
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {isPasskeyAvailable
            ? "指紋・顔認証・PINなどで確認できます"
            : "現在のメールアドレスに、確認コードを送信します"}
        </p>
      </div>
      <div className="flex w-full flex-col gap-3">
        {isPasskeyAvailable ? (
          <BusyButton
            busyLabel="確認しています"
            className="w-full"
            disabled={busyWith !== null}
            icon={Fingerprint}
            isBusy={busyWith === "passkey"}
            label="パスキーで確認する"
            onClick={onVerifyWithPasskey}
            size="lg"
            type="button"
          />
        ) : null}
        {email ? (
          <BusyButton
            busyLabel="確認コードを送信しています"
            className="w-full"
            disabled={busyWith !== null}
            icon={MailCheck}
            isBusy={busyWith === "sendCode"}
            label="メールの確認コードで確認する"
            onClick={() => onSendCode(email)}
            size="lg"
            type="button"
            variant={isPasskeyAvailable ? "ghost" : "default"}
          />
        ) : null}
      </div>
      {feedback.kind === "none" ? null : (
        <div className="w-full text-left">
          <ActionFeedback feedback={feedback} />
        </div>
      )}
    </div>
  );
}
