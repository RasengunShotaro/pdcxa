"use client";

import { useState } from "react";
import { toast } from "sonner";
import type {
  ConfirmEmailChangeResult,
  StartEmailChangeResult,
} from "@/lib/auth/email-change";
import type { EmailChangeFailureReason } from "@/lib/auth/email-change-failure";
import type { ChangeEmail } from "@/lib/auth/use-change-email";
import { EmailAddressForm } from "./email-address-form";
import {
  EmailChangeFeedback,
  type EmailFeedback,
} from "./email-change-feedback";
import { EmailCodeForm } from "./email-code-form";
import { EmailSummary } from "./email-summary";

interface ProfileEmailFieldProps extends ChangeEmail {
  currentEmail: string | null;
}

type Step =
  | { name: "address"; defaultEmail: string }
  | { name: "code"; email: string };

type ErrorReason = Exclude<EmailChangeFailureReason, "cancelled" | "offline">;

const CHANGED_MESSAGE = "メールアドレスを変更しました";
const PREVIOUS_REMAINS_MESSAGE =
  "メールアドレスを変更しましたが、以前のメールアドレスを削除できませんでした。管理者に連絡してください。";
const CANCELLED_MESSAGE =
  "本人確認が完了しなかったため、メールアドレスは変更していません";

const OFFLINE_MESSAGE =
  "通信できませんでした。インターネットの接続を確認して、もう一度お試しください。";

const ERROR_MESSAGE: Record<ErrorReason, string> = {
  sameAsCurrent: "現在と同じメールアドレスです。別のものを入力してください。",
  taken: "このメールアドレスは既に使われています。別のものを入力してください。",
  invalidEmail: "このメールアドレスは使えません。入力内容を確認してください。",
  notAllowed:
    "このメールアドレスには変更できません。別のものを入力してください。",
  incorrectCode: "確認コードが正しくありません。もう一度入力してください。",
  expiredCode: "確認コードの期限が切れました。コードを再送してください。",
  tooManyAttempts:
    "確認コードの入力回数が上限に達しました。コードを再送してください。",
  rateLimited: "操作の回数が多すぎます。時間をおいて再試行してください。",
  tooManyUnverified:
    "確認が終わっていないメールアドレスが上限に達しています。管理者に連絡してください。",
  unknown:
    "メールアドレスの変更に失敗しました。時間をおいて再試行してください。",
};

export function ProfileEmailField({
  currentEmail,
  startChange,
  confirmChange,
}: ProfileEmailFieldProps) {
  const [step, setStep] = useState<Step>({ name: "address", defaultEmail: "" });
  const [feedback, setFeedback] = useState<EmailFeedback>({ kind: "none" });

  const showResult = (
    result: Exclude<
      StartEmailChangeResult | ConfirmEmailChangeResult,
      { step: "codeSent" }
    >,
  ) => {
    if (result.ok) {
      setStep({ name: "address", defaultEmail: "" });
      if (result.previousEmail === "remains") {
        setFeedback({ kind: "warning", message: PREVIOUS_REMAINS_MESSAGE });
        toast.warning(PREVIOUS_REMAINS_MESSAGE);
        return;
      }
      setFeedback({ kind: "status", message: CHANGED_MESSAGE });
      toast.success(CHANGED_MESSAGE);
      return;
    }
    if (result.reason === "cancelled") {
      setFeedback({ kind: "status", message: CANCELLED_MESSAGE });
      toast.message(CANCELLED_MESSAGE);
      return;
    }
    if (result.reason === "offline") {
      setFeedback({ kind: "warning", message: OFFLINE_MESSAGE });
      toast.warning(OFFLINE_MESSAGE);
      return;
    }
    const message = ERROR_MESSAGE[result.reason];
    setFeedback({ kind: "error", message });
    toast.error(message);
  };

  const sendCode = async (email: string) => {
    setFeedback({ kind: "none" });
    const result = await startChange(email);
    if (result.ok && result.step === "codeSent") {
      setStep({ name: "code", email });
      setFeedback({ kind: "status", message: "確認コードを送りました" });
      return;
    }
    showResult(result);
  };

  const confirmCode = async (input: { email: string; code: string }) => {
    setFeedback({ kind: "none" });
    showResult(await confirmChange(input));
  };

  const cancel = (email: string) => {
    setFeedback({ kind: "none" });
    setStep({ name: "address", defaultEmail: email });
  };

  const feedbackSlot = <EmailChangeFeedback feedback={feedback} />;

  if (step.name === "code") {
    return (
      <EmailCodeForm
        email={step.email}
        feedback={feedbackSlot}
        onCancel={() => cancel(step.email)}
        onResend={() => sendCode(step.email)}
        onSubmit={(code) => confirmCode({ email: step.email, code })}
      />
    );
  }

  return (
    <div className="space-y-4">
      <EmailSummary
        email={currentEmail ?? "未設定"}
        label="現在のメールアドレス"
      />
      <EmailAddressForm
        defaultEmail={step.defaultEmail}
        feedback={feedbackSlot}
        key={currentEmail}
        onSubmit={sendCode}
      />
    </div>
  );
}
