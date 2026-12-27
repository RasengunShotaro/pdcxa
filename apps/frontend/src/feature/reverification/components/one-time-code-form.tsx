"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { Check, MailCheck } from "lucide-react";
import { m } from "motion/react";
import { type ReactNode, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { IconCircle } from "@/components/elements/icon-circle";
import { EASE_IN_OUT, SLOW_SECONDS } from "@/components/elements/motion-timing";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import {
  type OneTimeCodeSchema,
  oneTimeCodeSchema,
} from "../types/one-time-code";
import { BusyButton } from "./busy-button";
import { ResendCodeButton } from "./resend-code-button";

export type CodeSubmitOutcome = "accepted" | "codeRejected" | "failed";

interface OneTimeCodeFormProps {
  email: string;
  sentAt: number;
  submitLabel: string;
  busyLabel: string;
  backLabel: string;
  feedback: ReactNode;
  onSubmit: (code: string) => Promise<CodeSubmitOutcome>;
  onResend: () => Promise<void>;
  onBack: () => void;
}

const SLOT_INDEXES = [0, 1, 2, 3, 4, 5] as const;

export function OneTimeCodeForm({
  email,
  sentAt,
  submitLabel,
  busyLabel,
  backLabel,
  feedback,
  onSubmit,
  onResend,
  onBack,
}: OneTimeCodeFormProps) {
  const [isResending, setIsResending] = useState(false);
  const [isRejected, setIsRejected] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const form = useForm<OneTimeCodeSchema>({
    resolver: standardSchemaResolver(oneTimeCodeSchema),
    defaultValues: { code: "" },
  });
  const { setFocus } = form;
  const { isSubmitting } = form.formState;
  const isBusy = isSubmitting || isResending;

  useEffect(() => {
    setFocus("code");
  }, [setFocus]);

  const submit = async ({ code }: OneTimeCodeSchema) => {
    const outcome = await onSubmit(code);
    if (outcome !== "codeRejected") {
      return;
    }
    form.reset();
    setIsRejected(true);
    setIsShaking(true);
    setFocus("code");
  };

  const handleSubmit = form.handleSubmit(submit);

  const handleResend = async () => {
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

  return (
    <Form {...form}>
      <form
        aria-busy={isBusy}
        className="space-y-5"
        noValidate
        onSubmit={handleSubmit}
      >
        <div className="flex items-center gap-4">
          <IconCircle icon={MailCheck} />
          <dl className="grid min-w-0 gap-1">
            <dt className="text-sm text-muted-foreground">送信先</dt>
            <dd className="text-base leading-normal font-medium break-all">
              {email}
            </dd>
          </dl>
        </div>
        <FormField
          control={form.control}
          name="code"
          render={({ field, fieldState }) => {
            const isInvalid = isRejected || fieldState.invalid;
            return (
              <FormItem>
                <FormLabel>確認コード</FormLabel>
                <m.div
                  animate={{ x: isShaking ? [0, -4, 4, -4, 4, 0] : 0 }}
                  onAnimationComplete={() => setIsShaking(false)}
                  transition={{ duration: SLOW_SECONDS, ease: EASE_IN_OUT }}
                >
                  <FormControl>
                    <InputOTP
                      aria-invalid={isInvalid}
                      autoComplete="one-time-code"
                      maxLength={6}
                      pasteTransformer={(pasted) => pasted.replace(/\D/g, "")}
                      {...field}
                      onChange={(code) => {
                        setIsRejected(false);
                        field.onChange(code);
                      }}
                      onComplete={() => {
                        if (!isBusy) {
                          void handleSubmit();
                        }
                      }}
                    >
                      <InputOTPGroup className="w-full">
                        {SLOT_INDEXES.map((index) => (
                          <InputOTPSlot
                            aria-invalid={isInvalid}
                            className="h-12 flex-1 text-lg font-medium tabular-nums"
                            index={index}
                            key={index}
                          />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </FormControl>
                </m.div>
                <FormMessage />
                {feedback}
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <FormDescription>メールに届いた6桁の数字</FormDescription>
                  <ResendCodeButton
                    disabled={isBusy}
                    isResending={isResending}
                    key={sentAt}
                    onResend={handleResend}
                    sentAt={sentAt}
                  />
                </div>
              </FormItem>
            );
          }}
        />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
          <Button
            disabled={isBusy}
            onClick={onBack}
            type="button"
            variant="ghost"
          >
            {backLabel}
          </Button>
          <BusyButton
            busyLabel={busyLabel}
            disabled={isResending}
            icon={Check}
            isBusy={isSubmitting}
            label={submitLabel}
            type="submit"
          />
        </div>
      </form>
    </Form>
  );
}
