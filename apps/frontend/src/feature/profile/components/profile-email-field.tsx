"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ActionFeedback,
  type ActionFeedbackState,
} from "@/components/elements/action-feedback";
import {
  type StepDirection,
  StepTransition,
} from "@/components/elements/step-transition";
import type { CodeSubmitOutcome } from "@/feature/one-time-code/use-one-time-code-form";
import { OneTimeCodeForm } from "@/feature/reverification/components/one-time-code-form";
import type { EmailChangeFailureReason } from "@/lib/auth/email-change";
import type { ChangeEmail } from "@/lib/auth/use-change-email";
import { EmailAddressForm } from "./email-address-form";
import { EmailSummary } from "./email-summary";

interface ProfileEmailFieldProps extends ChangeEmail {
  currentEmail: string | null;
}

type StepContent =
  | { name: "summary" }
  | { name: "address"; defaultEmail: string }
  | { name: "code"; email: string; sentAt: number };

interface Step {
  content: StepContent;
  direction: StepDirection;
  visit: number;
}

type ErrorReason = Exclude<
  EmailChangeFailureReason,
  "reverificationStopped" | "offline"
>;

const CHANGED_MESSAGE = "メールアドレスを変更しました";
const STOPPED_MESSAGE =
  "本人確認が完了しなかったため、メールアドレスは変更されていません";
const OFFLINE_MESSAGE =
  "通信できませんでした。インターネットの接続を確認して、もう一度お試しください。";

const ERROR_MESSAGE: Record<ErrorReason, string> = {
  sameAsCurrent: "現在と同じメールアドレスです。別のものを入力してください。",
  taken: "このメールアドレスは既に使われています。別のものを入力してください。",
  invalidEmail: "このメールアドレスは使えません。入力内容を確認してください。",
  sendFailed:
    "確認コードを送信できませんでした。時間をおいて再試行してください。",
  incorrectCode: "確認コードが正しくありません。もう一度入力してください。",
  expiredCode: "確認コードの期限が切れました。確認コードを再送してください。",
  tooManyAttempts:
    "確認コードの入力回数が上限に達しました。確認コードを再送してください。",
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
    content: { name: "summary" },
    direction: "forward",
    visit: 0,
  });
  const changeRef = useRef<HTMLButtonElement>(null);
  const { content, direction, visit } = step;
  const returnsToSummary = content.name === "summary" && visit > 0;

  useEffect(() => {
    if (returnsToSummary) {
      changeRef.current?.focus();
    }
  }, [returnsToSummary]);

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

  const openStep = (next: Omit<Step, "visit">) =>
    setStep((current) => ({ ...next, visit: current.visit + 1 }));

  const closeForm = () =>
    openStep({ content: { name: "summary" }, direction: "back" });

  const sendCode = async (email: string) => {
    setFeedback({ kind: "none" });
    const result = await startChange(email);
    if (!result.ok) {
      showFailure(result.reason);
      return;
    }
    setStep((current) => ({
      content: { name: "code", email, sentAt: Date.now() },
      direction: "forward",
      visit:
        current.content.name === "code" ? current.visit : current.visit + 1,
    }));
    setFeedback({ kind: "status", message: "確認コードを送信しました" });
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
    closeForm();
    setFeedback({ kind: "success", message: CHANGED_MESSAGE });
    toast.success(CHANGED_MESSAGE);
    return "accepted";
  };

  const startEntry = () => {
    setFeedback({ kind: "none" });
    openStep({
      content: { name: "address", defaultEmail: "" },
      direction: "forward",
    });
  };

  const changeAddress = (email: string) => {
    setFeedback({ kind: "none" });
    openStep({
      content: { name: "address", defaultEmail: email },
      direction: "back",
    });
  };

  const cancel = () => {
    setFeedback({ kind: "none" });
    closeForm();
  };

  const feedbackSlot = <ActionFeedback feedback={feedback} />;

  return (
    <StepTransition direction={direction} step={String(visit)}>
      {content.name === "summary" ? (
        <div className="space-y-4">
          <EmailSummary
            changeRef={changeRef}
            email={currentEmail}
            onChange={startEntry}
          />
          {feedbackSlot}
        </div>
      ) : null}
      {content.name === "address" ? (
        <EmailAddressForm
          currentEmail={currentEmail}
          defaultEmail={content.defaultEmail}
          feedback={feedbackSlot}
          onCancel={cancel}
          onSubmit={sendCode}
        />
      ) : null}
      {content.name === "code" ? (
        <OneTimeCodeForm
          backLabel="メールアドレスを変更"
          busyLabel="変更しています"
          email={content.email}
          feedback={feedbackSlot}
          onBack={() => changeAddress(content.email)}
          onResend={() => sendCode(content.email)}
          onSubmit={(code) => confirmCode({ email: content.email, code })}
          sentAt={content.sentAt}
          submitLabel="変更する"
        />
      ) : null}
    </StepTransition>
  );
}
