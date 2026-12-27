"use client";

import { CircleCheck, TriangleAlert } from "lucide-react";
import { m } from "motion/react";
import {
  EASE_OUT,
  NORMAL_SECONDS,
  SLOW_SECONDS,
} from "@/components/elements/motion-timing";
import { Alert, AlertDescription } from "@/components/ui/alert";

export interface Failure {
  readonly severity: "warning" | "error";
  readonly message: string;
}

interface FailureAlertProps {
  failure: Failure | null;
  className?: string;
}

export function FailureAlert({ failure, className }: FailureAlertProps) {
  if (!failure) {
    return null;
  }
  return (
    <m.div
      animate={{ opacity: 1 }}
      initial={{ opacity: 0 }}
      transition={{ duration: NORMAL_SECONDS, ease: EASE_OUT }}
    >
      <Alert
        className={className}
        role="alert"
        variant={failure.severity === "error" ? "destructive" : "default"}
      >
        <TriangleAlert aria-hidden="true" />
        <AlertDescription>{failure.message}</AlertDescription>
      </Alert>
    </m.div>
  );
}

export type ActionFeedbackState =
  | { kind: "none" }
  | { kind: "success"; message: string }
  | { kind: "status"; message: string }
  | { kind: "warning"; message: string }
  | { kind: "error"; message: string };

interface ActionFeedbackProps {
  feedback: ActionFeedbackState;
}

export function ActionFeedback({ feedback }: ActionFeedbackProps) {
  return (
    <>
      {feedback.kind === "error" || feedback.kind === "warning" ? (
        <FailureAlert
          failure={{ severity: feedback.kind, message: feedback.message }}
        />
      ) : null}
      <p
        aria-live="polite"
        className="flex items-center gap-2 text-sm text-muted-foreground empty:sr-only"
        role="status"
      >
        {feedback.kind === "success" ? (
          <m.span
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex shrink-0 text-brand-ink"
            initial={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: SLOW_SECONDS, ease: EASE_OUT }}
          >
            <CircleCheck aria-hidden="true" className="size-5" />
          </m.span>
        ) : null}
        {feedback.kind === "success" || feedback.kind === "status"
          ? feedback.message
          : null}
      </p>
    </>
  );
}
