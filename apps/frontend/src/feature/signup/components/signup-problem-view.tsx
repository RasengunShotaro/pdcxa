"use client";

import {
  ArrowRight,
  Loader2,
  type LucideIcon,
  MailQuestion,
  MailX,
  RotateCw,
  TriangleAlert,
  UserCheck,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { IconCircle } from "@/components/elements/icon-circle";
import { Button } from "@/components/ui/button";
import { LOGIN_SUBMIT_CLASS } from "@/feature/signin/components/login-scene/login-field";
import type { SignupProblem } from "../signup-state";

interface SignupProblemViewProps {
  problem: SignupProblem;
  onRetry: () => Promise<void>;
}

interface ProblemContent {
  readonly icon: LucideIcon;
  readonly tone: "primary" | "problem";
  readonly message: string;
}

const contentOf = (problem: SignupProblem): ProblemContent => {
  switch (problem.status) {
    case "linkIncomplete":
      return {
        icon: MailQuestion,
        tone: "problem",
        message:
          "招待の情報を読み取れませんでした。招待メールのリンクを、もう一度開いてください。",
      };
    case "invalidInvitation":
      return {
        icon: MailX,
        tone: "problem",
        message:
          "この招待リンクは無効です。招待した方に、もう一度招待を送ってもらってください。",
      };
    case "alreadyRegistered":
      return {
        icon: UserCheck,
        tone: "primary",
        message: "ログイン画面からログインしてください",
      };
    case "checkFailed":
      return problem.reason === "offline"
        ? {
            icon: WifiOff,
            tone: "problem",
            message:
              "通信できませんでした。インターネットの接続を確認して、もう一度お試しください。",
          }
        : {
            icon: TriangleAlert,
            tone: "problem",
            message:
              "招待を確認できませんでした。時間をおいて再試行してください。",
          };
  }
};

export function SignupProblemView({
  problem,
  onRetry,
}: SignupProblemViewProps) {
  const messageRef = useRef<HTMLDivElement>(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const { icon, tone, message } = contentOf(problem);

  useEffect(() => {
    messageRef.current?.focus();
  }, []);

  const handleRetry = async () => {
    setIsRetrying(true);
    await onRetry();
    setIsRetrying(false);
  };

  return (
    <div className="grid justify-items-center gap-4 pt-2 text-center">
      <IconCircle icon={icon} tone={tone} />
      <div
        className="text-sm font-medium text-balance [word-break:auto-phrase] outline-none"
        ref={messageRef}
        role="alert"
        tabIndex={-1}
      >
        {message}
      </div>
      {problem.status === "alreadyRegistered" ? (
        <Button asChild className={LOGIN_SUBMIT_CLASS}>
          <Link href="/signin">
            ログインへ進む
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </Button>
      ) : null}
      {problem.status === "checkFailed" ? (
        <Button
          className={LOGIN_SUBMIT_CLASS}
          disabled={isRetrying}
          onClick={handleRetry}
          type="button"
        >
          {isRetrying ? (
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <RotateCw aria-hidden="true" className="size-4" />
          )}
          {isRetrying ? "確認しています" : "もう一度確認する"}
        </Button>
      ) : null}
    </div>
  );
}
