"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { StepTransition } from "@/components/elements/step-transition";
import { メールでログインした直後の印 } from "@/feature/passkey/just-signed-in";
import { LoginSheet } from "@/feature/signin/components/login-scene/login-sheet";
import { アプリへ入る演出を始める } from "@/feature/signin/transition/enter-app-transition";
import { useAcceptInvitation } from "../hooks/use-accept-invitation";
import type {
  AcceptInvitationResult,
  InvitationFlow,
  SignupProfile,
} from "../invitation";
import { 招待のトークンを除いたURL } from "../invitation-url";
import {
  type SignupState,
  招待を確かめた結果から画面を決める,
} from "../signup-state";
import { SignupForm } from "./signup-form";
import { SignupProblemView } from "./signup-problem-view";
import { SignupSkeleton } from "./signup-skeleton";

interface SignupPanelProps {
  token: string | null;
  flow?: InvitationFlow;
}

const DESCRIPTION: Record<SignupState["status"], string> = {
  notChecked: "表示名とIDを入力してください。",
  checking: "表示名とIDを入力してください。",
  ready: "表示名とIDを入力してください。",
  linkIncomplete: "登録に進めませんでした。",
  invalidInvitation: "登録に進めませんでした。",
  checkFailed: "登録に進めませんでした。",
  alreadyRegistered: "このメールアドレスは、登録が済んでいます。",
};

const stepOf = (state: SignupState): string =>
  state.status === "notChecked" ? "checking" : state.status;

export function SignupPanel({ token, flow }: SignupPanelProps) {
  const seam = useAcceptInvitation();
  const { checkInvitation, acceptInvitation } = flow ?? seam;
  const router = useRouter();
  const [state, setState] = useState<SignupState>(
    token === null ? { status: "linkIncomplete" } : { status: "notChecked" },
  );

  useEffect(() => {
    if (token === null) {
      return;
    }
    let isCurrent = true;
    window.history.replaceState(
      window.history.state,
      "",
      招待のトークンを除いたURL(window.location.href),
    );
    const check = async () => {
      setState({ status: "checking" });
      const result = await checkInvitation(token);
      if (isCurrent) {
        setState(招待を確かめた結果から画面を決める(result));
      }
    };
    check();
    return () => {
      isCurrent = false;
    };
  }, [token, checkInvitation]);

  const retry = async () => {
    if (token !== null) {
      setState(
        招待を確かめた結果から画面を決める(await checkInvitation(token)),
      );
    }
  };

  const register = async (
    profile: SignupProfile,
  ): Promise<AcceptInvitationResult> => {
    if (token === null) {
      return { ok: false, reason: "invalidInvitation" };
    }
    const result = await acceptInvitation({ token, ...profile });
    if (result.ok) {
      メールでログインした直後の印.付ける();
      アプリへ入る演出を始める();
      router.replace("/");
      return result;
    }
    if (
      result.reason === "invalidInvitation" ||
      result.reason === "alreadyRegistered"
    ) {
      setState({ status: result.reason });
    }
    return result;
  };

  const renderStep = () => {
    switch (state.status) {
      case "notChecked":
      case "checking":
        return <SignupSkeleton isChecking={state.status === "checking"} />;
      case "ready":
        return <SignupForm email={state.email} onSubmit={register} />;
      default:
        return <SignupProblemView onRetry={retry} problem={state} />;
    }
  };

  return (
    <LoginSheet
      description={DESCRIPTION[state.status]}
      footer={
        state.status === "alreadyRegistered" ? null : (
          <Link
            className="justify-self-end px-1 text-sm underline decoration-foreground/40 underline-offset-4 transition-colors hover:decoration-foreground"
            href="/signin"
          >
            登録済みの方はログイン
          </Link>
        )
      }
      title="登録"
    >
      <StepTransition step={stepOf(state)}>{renderStep()}</StepTransition>
    </LoginSheet>
  );
}
