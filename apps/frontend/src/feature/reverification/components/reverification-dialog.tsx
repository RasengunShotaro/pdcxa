"use client";

import { useState } from "react";
import {
  ActionFeedback,
  type ActionFeedbackState,
} from "@/components/elements/action-feedback";
import { GlassSheet } from "@/components/elements/glass-sheet";
import { StepTransition } from "@/components/elements/step-transition";
import type { CodeSubmitOutcome } from "@/feature/one-time-code/use-one-time-code-form";
import type { SignInFlow } from "@/lib/auth/sign-in-flow";
import type { 再確認した人 } from "../reverification";
import { OneTimeCodeForm } from "./one-time-code-form";
import {
  type BusyWith,
  ReverificationMethodStep,
} from "./reverification-method-step";

export type ReverificationMethod = "passkey" | "code";

export interface ReverificationDialogProps {
  isOpen: boolean;
  email: string | null;
  isPasskeyAvailable: boolean;
  flow: SignInFlow;
  onSignedIn: (method: ReverificationMethod) => Promise<再確認した人>;
  onCancel: () => void;
}

type Step = { name: "method" } | { name: "code"; sentAt: number };

const OFFLINE_MESSAGE =
  "通信できませんでした。インターネットの接続を確認して、もう一度お試しください。";

const SEND_CODE_MESSAGE = {
  tooMany: "操作の回数が多すぎます。時間をおいて再試行してください。",
  offline: OFFLINE_MESSAGE,
  unknown: "確認コードを送信できませんでした。時間をおいて再試行してください。",
} as const;

const CODE_MESSAGE = {
  incorrectCode: "確認コードが正しくありません。もう一度入力してください。",
  offline: OFFLINE_MESSAGE,
  unknown: "本人確認に失敗しました。時間をおいて再試行してください。",
} as const;

const UNKNOWN_PERSON_MESSAGE =
  "本人確認ができませんでした。もう一度お試しください。";
const PASSKEY_FAILED_MESSAGE = "パスキーで確認できませんでした。";

interface ReverificationStepsProps
  extends Omit<ReverificationDialogProps, "isOpen" | "onCancel"> {
  busyWith: BusyWith | null;
  onBusyChange: (busyWith: BusyWith | null) => void;
}

function ReverificationSteps({
  email,
  isPasskeyAvailable,
  flow,
  onSignedIn,
  busyWith,
  onBusyChange,
}: ReverificationStepsProps) {
  const [step, setStep] = useState<Step>({ name: "method" });
  const [feedback, setFeedback] = useState<ActionFeedbackState>({
    kind: "none",
  });

  const showError = (message: string) =>
    setFeedback({ kind: "error", message });

  const runWhileBusy = async <T,>(input: {
    as: BusyWith;
    run: () => Promise<T>;
  }): Promise<T> => {
    setFeedback({ kind: "none" });
    onBusyChange(input.as);
    try {
      return await input.run();
    } finally {
      onBusyChange(null);
    }
  };

  const identify = async (method: ReverificationMethod): Promise<void> => {
    if ((await onSignedIn(method)) === "unknown") {
      showError(UNKNOWN_PERSON_MESSAGE);
    }
  };

  const verifyWithPasskey = () =>
    runWhileBusy({
      as: "passkey",
      run: async () => {
        const result = await flow.signInWithPasskey();
        if (result.ok) {
          await identify("passkey");
          return;
        }
        showError(
          email
            ? `${PASSKEY_FAILED_MESSAGE}もう一度試すか、メールの確認コードで本人確認をしてください。`
            : `${PASSKEY_FAILED_MESSAGE}もう一度お試しください。`,
        );
      },
    });

  const sendCode = (to: string) =>
    runWhileBusy({
      as: "sendCode",
      run: async () => {
        const result = await flow.sendCode(to);
        if (!result.ok) {
          showError(SEND_CODE_MESSAGE[result.reason]);
          return;
        }
        setStep({ name: "code", sentAt: Date.now() });
        setFeedback({ kind: "status", message: "確認コードを送信しました" });
      },
    });

  const verifyWithCode = (input: { email: string; code: string }) =>
    runWhileBusy<CodeSubmitOutcome>({
      as: "code",
      run: async () => {
        const result = await flow.signInWithCode(input);
        if (result.ok) {
          await identify("code");
          return "accepted";
        }
        showError(CODE_MESSAGE[result.reason]);
        return result.reason === "incorrectCode" ? "codeRejected" : "failed";
      },
    });

  if (!isPasskeyAvailable && !email) {
    return (
      <ActionFeedback
        feedback={{
          kind: "error",
          message:
            "このブラウザでは本人確認ができません。パスキーを使えるブラウザで開いてください。",
        }}
      />
    );
  }

  return (
    <StepTransition
      direction={step.name === "code" ? "forward" : "back"}
      step={step.name}
    >
      {step.name === "code" && email ? (
        <OneTimeCodeForm
          backLabel={isPasskeyAvailable ? "ほかの方法で確認する" : "戻る"}
          busyLabel="確認しています"
          email={email}
          feedback={<ActionFeedback feedback={feedback} />}
          onBack={() => {
            setFeedback({ kind: "none" });
            setStep({ name: "method" });
          }}
          onResend={() => sendCode(email)}
          onSubmit={(code) => verifyWithCode({ email, code })}
          sentAt={step.sentAt}
          submitLabel="確認する"
        />
      ) : (
        <ReverificationMethodStep
          busyWith={busyWith}
          email={email}
          feedback={feedback}
          isPasskeyAvailable={isPasskeyAvailable}
          onSendCode={sendCode}
          onVerifyWithPasskey={verifyWithPasskey}
        />
      )}
    </StepTransition>
  );
}

export function ReverificationDialog({
  isOpen,
  onCancel,
  ...steps
}: ReverificationDialogProps) {
  const [busyWith, setBusyWith] = useState<BusyWith | null>(null);

  return (
    <GlassSheet
      description="パスキーまたはメールの確認コードで本人確認をする"
      onOpenChange={(open) => {
        if (!open && busyWith === null) {
          onCancel();
        }
      }}
      open={isOpen}
      title="本人確認"
    >
      <div className="rounded-2xl bg-sheet-group p-5">
        <ReverificationSteps
          {...steps}
          busyWith={busyWith}
          onBusyChange={setBusyWith}
        />
      </div>
    </GlassSheet>
  );
}
