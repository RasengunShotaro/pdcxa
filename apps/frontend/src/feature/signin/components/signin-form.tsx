"use client";

import { Check, Fingerprint, type LucideIcon, MailCheck } from "lucide-react";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";
import type { StepDirection } from "@/components/elements/step-transition";
import { メールでログインした直後の印 } from "@/feature/passkey/just-signed-in";
import { 本人と確認できない人のログアウト } from "@/feature/reverification/forced-sign-out";
import { パスキーの印 } from "@/lib/auth/passkey-mark";
import type { SignInFlow } from "@/lib/auth/sign-in-flow";
import { useSignInFlow } from "@/lib/auth/use-sign-in-flow";
import {
  type LoadPage,
  loadPage as loadFromServer,
} from "@/lib/navigation/load-page";
import { useMethodChangePeriod } from "../hooks/use-method-change-period";
import { useMoveToApp } from "../hooks/use-move-to-app";
import { useSendSupportRequest } from "../hooks/use-send-support-request";
import { useSigninDevice } from "../hooks/use-signin-device";
import { ログイン手段を決める } from "../signin-methods";
import { アプリへ入る演出を始める } from "../transition/enter-app-transition";
import type { SendSupportRequest } from "../types/support-request";
import { CodeSignIn } from "./code-signin";
import { LoginSheet } from "./login-scene/login-sheet";
import { MethodChangeNotice } from "./method-change-notice";
import { SignInMethodsStep } from "./signin-methods-step";
import { SupportAccepted } from "./support-accepted";
import { SupportRequestForm } from "./support-request-form";

interface SignInFormProps {
  flow?: SignInFlow;
  sendSupportRequest?: SendSupportRequest;
  loadPage?: LoadPage;
  now?: () => Date;
}

const 今の時刻 = (): Date => new Date();

type StepName = "methods" | "code" | "support" | "supportAccepted";

interface Progress {
  readonly step: StepName;
  readonly direction: StepDirection;
  readonly hasMoved: boolean;
  readonly supportOpenedFrom: StepName;
}

interface Step {
  readonly title: string;
  readonly description?: string;
  readonly icon?: LucideIcon;
  readonly popsIcon?: boolean;
  readonly hidesIconOnPhone?: boolean;
  readonly isWelcome?: boolean;
  readonly body: ReactNode;
}

const FIRST_PROGRESS: Progress = {
  step: "methods",
  direction: "forward",
  hasMoved: false,
  supportOpenedFrom: "methods",
};

const SUPPORT_TITLE = "メールが使えない方";

export function SignInForm({
  flow,
  sendSupportRequest,
  loadPage = loadFromServer,
  now = 今の時刻,
}: SignInFormProps) {
  const connectedFlow = useSignInFlow();
  const connectedSupport = useSendSupportRequest();
  const signIn = flow ?? connectedFlow;
  const sendRequest = sendSupportRequest ?? connectedSupport.sendSupportRequest;
  const device = useSigninDevice();
  const isMethodChangePeriod = useMethodChangePeriod(now);
  const { isMoving: isLeaving, moveToApp } = useMoveToApp({
    history: "push",
    loadPage,
  });
  const [progress, setProgress] = useState(FIRST_PROGRESS);
  const [email, setEmail] = useState("");
  const [sentAt, setSentAt] = useState(0);
  const [hasPasskeyFailed, setHasPasskeyFailed] = useState(false);
  const [hasChosenEmail, setHasChosenEmail] = useState(false);

  const methods = ログイン手段を決める({
    ...device,
    パスキーに失敗した: hasPasskeyFailed,
    メールを選んだ: hasChosenEmail,
  });

  const isWelcome = methods.パスキー && !methods.メール;
  const showsMethodChange =
    isMethodChangePeriod && !device.使ったことがある && !hasPasskeyFailed;

  const moveTo = (next: { step: StepName; direction: StepDirection }) =>
    setProgress((current) => ({ ...current, ...next, hasMoved: true }));

  const enterApp = () => {
    本人と確認できない人のログアウト.reset();
    アプリへ入る演出を始める();
    moveToApp();
    toast.success("ログインしました!");
  };

  const signInWithPasskey = async () => {
    const result = await signIn.signInWithPasskey();
    if (result.ok) {
      enterApp();
      パスキーの印.付ける();
    } else {
      パスキーの印.消す();
      setHasPasskeyFailed(true);
    }
    return result;
  };

  const sendCode = async (address: string) => {
    const result = await signIn.sendCode(address);
    if (result.ok) {
      setEmail(address);
      setSentAt(Date.now());
      moveTo({ step: "code", direction: "forward" });
    }
    return result;
  };

  const signInWithCode = async (code: string) => {
    const result = await signIn.signInWithCode({ email, code });
    if (result.ok) {
      メールでログインした直後の印.付ける();
      enterApp();
    }
    return result;
  };

  const openSupport = (address: string) => {
    setEmail(address);
    setProgress((current) => ({
      step: "support",
      direction: "forward",
      hasMoved: true,
      supportOpenedFrom: current.step,
    }));
  };

  const requestSupport: SendSupportRequest = async (input) => {
    const result = await sendRequest(input);
    if (result.ok) moveTo({ step: "supportAccepted", direction: "forward" });
    return result;
  };

  const steps: Record<StepName, Step> = {
    methods: {
      title: isWelcome ? "おかえりなさい" : "ログイン",
      isWelcome,
      description: methods.パスキー
        ? "指紋・顔認証・PINなどでログイン"
        : "メールに届く確認コードでログインできます",
      icon: methods.パスキー ? Fingerprint : MailCheck,
      hidesIconOnPhone: showsMethodChange,
      body: (
        <>
          {showsMethodChange ? (
            <MethodChangeNotice supportsPasskey={methods.パスキー} />
          ) : null}
          <SignInMethodsStep
            defaultEmail={email}
            isLeaving={isLeaving}
            methods={methods}
            onChooseEmail={() => setHasChosenEmail(true)}
            onOpenSupport={openSupport}
            onPasskey={signInWithPasskey}
            onSendCode={sendCode}
            shouldFocusEmail={progress.hasMoved || hasChosenEmail}
          />
        </>
      ),
    },
    code: {
      title: "確認コードを入力",
      icon: MailCheck,
      hidesIconOnPhone: true,
      body: (
        <CodeSignIn
          email={email}
          isLeaving={isLeaving}
          onChangeEmail={() => moveTo({ step: "methods", direction: "back" })}
          onOpenSupport={() => openSupport(email)}
          onResend={() => sendCode(email)}
          onSubmit={signInWithCode}
          sentAt={sentAt}
        />
      ),
    },
    support: {
      title: SUPPORT_TITLE,
      description:
        "メールを受け取れずログインできない場合は、運営にお問い合わせください",
      body: (
        <SupportRequestForm
          defaultEmail={email}
          onBack={() =>
            moveTo({ step: progress.supportOpenedFrom, direction: "back" })
          }
          onSubmit={requestSupport}
        />
      ),
    },
    supportAccepted: {
      title: SUPPORT_TITLE,
      icon: Check,
      popsIcon: true,
      body: (
        <SupportAccepted
          onBack={() => moveTo({ step: "methods", direction: "back" })}
        />
      ),
    },
  };
  const { body, ...heading } = steps[progress.step];

  return (
    <LoginSheet
      {...heading}
      direction={progress.direction}
      step={progress.step}
    >
      {body}
    </LoginSheet>
  );
}
