"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { Loader2, LogIn, RotateCw } from "lucide-react";
import { m, useAnimationControls, useReducedMotionConfig } from "motion/react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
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
import type { CodeSignInResult, SendCodeResult } from "@/lib/auth/sign-in-flow";
import { useResendWait } from "@/lib/auth/use-resend-wait";
import {
  CODE_SENT_MESSAGE,
  SIGNIN_FAILURE,
  type SigninFailure,
} from "../signin-messages";
import { type SigninCodeSchema, signinCodeSchema } from "../types/signin-form";
import { LoginFeedback } from "./login-feedback";
import {
  LOGIN_LABEL_CLASS,
  LOGIN_OTP_SLOT_CLASS,
  LOGIN_SUBMIT_CLASS,
} from "./login-scene/login-field";
import { SupportLink } from "./support-link";

interface CodeSignInProps {
  email: string;
  sentAt: number;
  isLeaving: boolean;
  onSubmit: (code: string) => Promise<CodeSignInResult>;
  onResend: () => Promise<SendCodeResult>;
  onChangeEmail: () => void;
  onOpenSupport: () => void;
}

const CODE_POSITIONS = [0, 1, 2, 3, 4, 5] as const;

export function CodeSignIn({
  email,
  sentAt,
  isLeaving,
  onSubmit,
  onResend,
  onChangeEmail,
  onOpenSupport,
}: CodeSignInProps) {
  const [failure, setFailure] = useState<SigninFailure | null>(null);
  const [isResending, setIsResending] = useState(false);
  const resendWait = useResendWait(sentAt);
  const shake = useAnimationControls();
  const shouldReduceMotion = useReducedMotionConfig();
  const form = useForm<SigninCodeSchema>({
    resolver: standardSchemaResolver(signinCodeSchema),
    defaultValues: { code: "" },
  });
  const { setFocus } = form;
  const isChecking = form.formState.isSubmitting || isLeaving;
  const isBusy = isChecking || isResending;

  useEffect(() => {
    setFocus("code");
  }, [setFocus]);

  const signIn = async ({ code }: SigninCodeSchema) => {
    setFailure(null);
    const result = await onSubmit(code);
    if (result.ok) return;
    const failed = SIGNIN_FAILURE[result.reason];
    setFailure(failed);
    if (failed.severity === "warning") {
      toast.warning(failed.message);
      return;
    }
    form.reset();
    setFocus("code");
    if (shouldReduceMotion) return;
    shake.start({
      x: [0, -4, 4, 0],
      transition: { duration: SLOW_SECONDS, ease: EASE_IN_OUT },
    });
  };

  const submit = form.handleSubmit(signIn);

  const resend = async () => {
    setFailure(null);
    setIsResending(true);
    form.reset();
    const result = await onResend().finally(() => setIsResending(false));
    if (result.ok) {
      toast.message(CODE_SENT_MESSAGE);
      setFocus("code");
      return;
    }
    const failed = SIGNIN_FAILURE[result.reason];
    setFailure(failed);
    toast.warning(failed.message);
  };

  return (
    <Form {...form}>
      <form
        aria-busy={isBusy}
        className="grid grid-cols-1 gap-4"
        noValidate
        onSubmit={submit}
      >
        <FormField
          control={form.control}
          name="code"
          render={({ field, fieldState }) => (
            <FormItem className="grid-cols-1 gap-4">
              <FormDescription className="px-1 text-foreground" role="status">
                {CODE_SENT_MESSAGE}
              </FormDescription>
              <div className="flex flex-wrap items-center justify-between gap-x-2 px-1">
                <p className="text-sm font-medium break-all">{email}</p>
                <Button
                  className="shrink-0 px-0 text-foreground underline decoration-foreground/40"
                  disabled={isBusy}
                  onClick={onChangeEmail}
                  size="sm"
                  type="button"
                  variant="link"
                >
                  メールアドレスを変更
                </Button>
              </div>
              <div className="grid gap-2">
                <FormLabel className={LOGIN_LABEL_CLASS}>確認コード</FormLabel>
                <m.div animate={shake}>
                  <FormControl>
                    <InputOTP
                      autoComplete="one-time-code"
                      maxLength={6}
                      onComplete={() => {
                        if (!isBusy) submit();
                      }}
                      pasteTransformer={(pasted) => pasted.replace(/\D/g, "")}
                      {...field}
                    >
                      <InputOTPGroup className="w-full">
                        {CODE_POSITIONS.map((position) => (
                          <InputOTPSlot
                            aria-invalid={
                              fieldState.invalid ||
                              failure?.severity === "error"
                            }
                            className={LOGIN_OTP_SLOT_CLASS}
                            index={position}
                            key={position}
                          />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </FormControl>
                </m.div>
                <FormMessage />
                <LoginFeedback failure={failure} />
              </div>
            </FormItem>
          )}
        />
        <Button className={LOGIN_SUBMIT_CLASS} disabled={isBusy} type="submit">
          {isChecking ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : (
            <LogIn aria-hidden="true" />
          )}
          {isChecking ? "確認しています" : "ログイン"}
        </Button>
        <div className="grid">
          <Button
            className="h-10 justify-self-center tabular-nums hover:bg-foreground/10 dark:hover:bg-foreground/10"
            disabled={isBusy || resendWait > 0}
            onClick={resend}
            type="button"
            variant="ghost"
          >
            {isResending ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : (
              <RotateCw aria-hidden="true" />
            )}
            {isResending
              ? "送信しています"
              : resendWait > 0
                ? `再送する（あと${resendWait}秒）`
                : "再送する"}
          </Button>
          <SupportLink disabled={isBusy} onClick={onOpenSupport} />
        </div>
      </form>
    </Form>
  );
}
