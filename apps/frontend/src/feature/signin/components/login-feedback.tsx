"use client";

import { TriangleAlert } from "lucide-react";
import { m } from "motion/react";
import { EASE_OUT, NORMAL_SECONDS } from "@/components/elements/motion-timing";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { SigninFailure } from "../signin-messages";
import { LOGIN_ALERT_CLASS } from "./login-scene/login-field";

interface LoginFeedbackProps {
  failure: SigninFailure | null;
}

export function LoginFeedback({ failure }: LoginFeedbackProps) {
  if (!failure) return null;
  return (
    <m.div
      animate={{ opacity: 1 }}
      initial={{ opacity: 0 }}
      transition={{ duration: NORMAL_SECONDS, ease: EASE_OUT }}
    >
      <Alert
        className={LOGIN_ALERT_CLASS}
        variant={failure.severity === "error" ? "destructive" : "default"}
      >
        <TriangleAlert aria-hidden="true" />
        <AlertDescription>{failure.message}</AlertDescription>
      </Alert>
    </m.div>
  );
}
