"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { useEffect, useState } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";
import { type OneTimeCodeSchema, oneTimeCodeSchema } from "./one-time-code";

export type CodeSubmitOutcome = "accepted" | "codeRejected" | "failed";

interface UseOneTimeCodeFormInput {
  readonly isLocked?: boolean;
  readonly onSubmit: (code: string) => Promise<CodeSubmitOutcome>;
  readonly onResend: () => Promise<void>;
}

export interface OneTimeCodeFormState {
  readonly form: UseFormReturn<OneTimeCodeSchema>;
  readonly isSubmitting: boolean;
  readonly isResending: boolean;
  readonly isBusy: boolean;
  readonly isRejected: boolean;
  readonly isShaking: boolean;
  readonly submit: () => Promise<void>;
  readonly resend: () => Promise<void>;
  readonly clearRejection: () => void;
  readonly stopShaking: () => void;
}

export const useOneTimeCodeForm = ({
  isLocked = false,
  onSubmit,
  onResend,
}: UseOneTimeCodeFormInput): OneTimeCodeFormState => {
  const [isResending, setIsResending] = useState(false);
  const [isRejected, setIsRejected] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const form = useForm<OneTimeCodeSchema>({
    resolver: standardSchemaResolver(oneTimeCodeSchema),
    defaultValues: { code: "" },
  });
  const { setFocus } = form;
  const isSubmitting = form.formState.isSubmitting || isLocked;

  useEffect(() => {
    setFocus("code");
  }, [setFocus]);

  const submit = form.handleSubmit(async ({ code }) => {
    if ((await onSubmit(code)) !== "codeRejected") {
      return;
    }
    form.reset();
    setIsRejected(true);
    setIsShaking(true);
    setFocus("code");
  });

  const resend = async () => {
    setIsResending(true);
    setIsRejected(false);
    form.reset();
    setFocus("code");
    try {
      await onResend();
    } finally {
      setIsResending(false);
    }
  };

  return {
    form,
    isSubmitting,
    isResending,
    isBusy: isSubmitting || isResending,
    isRejected,
    isShaking,
    submit,
    resend,
    clearRejection: () => setIsRejected(false),
    stopShaking: () => setIsShaking(false),
  };
};
