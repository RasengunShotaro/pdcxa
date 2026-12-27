"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  ActionFeedback,
  type ActionFeedbackState,
} from "@/feature/reverification/components/action-feedback";
import {
  type CodeSubmitOutcome,
  OneTimeCodeForm,
} from "@/feature/reverification/components/one-time-code-form";
import { StepTransition } from "@/feature/reverification/components/step-transition";
import type { EmailChangeFailureReason } from "@/lib/auth/email-change";
import type { ChangeEmail } from "@/lib/auth/use-change-email";
import { EmailAddressForm } from "./email-address-form";
import { EmailSummary } from "./email-summary";

interface ProfileEmailFieldProps extends ChangeEmail {
  currentEmail: string | null;
}

type Step =
  | { name: "address"; defaultEmail: string; visit: number }
  | { name: "code"; email: string; sentAt: number; visit: number };

type ErrorReason = Exclude<
  EmailChangeFailureReason,
  "reverificationStopped" | "offline"
>;

const CHANGED_MESSAGE = "メールアドレスを変更しました";
const STOPPED_MESSAGE =
  "本人確認が完了しなかったため、メールアドレスは変更していません";
const OFFLINE_MESSAGE =
  "通信できませんでした。インターネットの接続を確認して、もう一度お試しください。";

const ERROR_MESSAGE: Record<ErrorReason, string> = {
  sameAsCurrent: "現在と同じメールアドレスです。別のものを入力してください。",
  taken: "このメールアドレスは既に使われています。別のものを入力してください。",
  invalidEmail: "このメールアドレスは使えません。入力内容を確認してください。",
  sendFailed: "確認コードを送れませんでした。時間をおいて再試行してください。",
  incorrectCode: "確認コードが正しくありません。もう一度入力してください。",
  expiredCode: "確認コードの期限が切れました。コードを再送してください。",
  tooManyAttempts:
    "確認コードの入力回数が上限に達しました。コードを再送してください。",
  rateLimited: "操作の回数が多すぎます。時間をおいて再試行してください。",
  notFresh: "本人確認の期限が切れました。もう一度お試しください。",
  unknown:
    "メールアドレスの変更に失敗しました。時間をおいて再試行してください。",
};

const CODE_REJECTED_REASONS: ReadonlySet<EmailChangeFailureReason> = new Set([
  "incorrectCode",
  "expiredCode",
  "tooManyAttempts",
]);

export function ProfileEmailField({
  currentEmail,
  startChange,
  confirmChange,
}: ProfileEmailFieldProps) {
  const [step, setStep] = useState<Step>({
    name: "address",
    defaultEmail: "",
    visit: 0,
  });
  const [feedback, setFeedback] = useState<ActionFeedbackState>({
    kind: "none",
  });

  const showFailure = (reason: EmailChangeFailureReason) => {
    if (reason === "reverificationStopped") {
      setFeedback({ kind: "status", message: STOPPED_MESSAGE });
      toast.message(STOPPED_MESSAGE);
      return;
    }
    if (reason === "offline") {
      setFeedback({ kind: "warning", message: OFFLINE_MESSAGE });
      toast.warning(OFFLINE_MESSAGE);
      return;
    }
    const message = ERROR_MESSAGE[reason];
    setFeedback({ kind: "error", message });
    toast.error(message);
  };

  const openAddress = (defaultEmail: string) =>
    setStep((current) => ({
      name: "address",
      defaultEmail,
      visit: current.visit + 1,
    }));

  const sendCode = async (email: string) => {
    setFeedback({ kind: "none" });
    const result = await startChange(email);
    if (!result.ok) {
      showFailure(result.reason);
      return;
    }
    setStep((current) => ({
      name: "code",
      email,
      sentAt: Date.now(),
      visit: current.name === "code" ? current.visit : current.visit + 1,
    }));
    setFeedback({ kind: "status", message: "確認コードを送りました" });
  };

  const confirmCode = async (input: {
    email: string;
    code: string;
  }): Promise<CodeSubmitOutcome> => {
    setFeedback({ kind: "none" });
    const result = await confirmChange(input);
    if (!result.ok) {
      showFailure(result.reason);
      return CODE_REJECTED_REASONS.has(result.reason)
        ? "codeRejected"
        : "failed";
    }
    openAddress("");
    setFeedback({ kind: "success", message: CHANGED_MESSAGE });
    toast.success(CHANGED_MESSAGE);
    return "accepted";
  };

  const changeAddress = (email: string) => {
    setFeedback({ kind: "none" });
    openAddress(email);
  };

  const feedbackSlot = <ActionFeedback feedback={feedback} />;

  return (
    <StepTransition
      direction={step.name === "code" ? "forward" : "back"}
      stepKey={String(step.visit)}
    >
      {step.name === "code" ? (
        <OneTimeCodeForm
          backLabel="アドレスを変える"
          busyLabel="変更しています"
          email={step.email}
          feedback={feedbackSlot}
          onBack={() => changeAddress(step.email)}
          onResend={() => sendCode(step.email)}
          onSubmit={(code) => confirmCode({ email: step.email, code })}
          sentAt={step.sentAt}
          submitLabel="変更する"
        />
      ) : (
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
      )}
    </StepTransition>
  );
}
