"use client";

import { ArrowLeft, LogIn } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { FailureAlert } from "@/components/elements/action-feedback";
import { BusyButton } from "@/components/elements/busy-button";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormDescription,
  FormField,
  FormItem,
} from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { OneTimeCodeInput } from "@/feature/one-time-code/components/one-time-code-input";
import { ResendCodeButton } from "@/feature/one-time-code/components/resend-code-button";
import {
  type CodeSubmitOutcome,
  useOneTimeCodeForm,
} from "@/feature/one-time-code/use-one-time-code-form";
import type { CodeSignInResult, SendCodeResult } from "@/lib/auth/sign-in-flow";
import {
  CODE_SENT_MESSAGE,
  SIGNIN_FAILURE,
  type SigninFailure,
} from "../signin-messages";
import { CodeNotReceivedHelp } from "./code-not-received-help";
import {
  LOGIN_ALERT_CLASS,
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

  const signIn = async (code: string): Promise<CodeSubmitOutcome> => {
    setFailure(null);
    const result = await onSubmit(code);
    if (result.ok) return "accepted";
    const failed = SIGNIN_FAILURE[result.reason];
    setFailure(failed);
    if (failed.severity === "error") return "codeRejected";
    toast.warning(failed.message);
    return "failed";
  };

  const resendCode = async () => {
    setFailure(null);
    const result = await onResend();
    if (result.ok) {
      toast.message(CODE_SENT_MESSAGE);
      return;
    }
    const failed = SIGNIN_FAILURE[result.reason];
    setFailure(failed);
    toast.warning(failed.message);
  };

  const codeForm = useOneTimeCodeForm({
    isLocked: isLeaving,
    onSubmit: signIn,
    onResend: resendCode,
  });
  const { form, isBusy, isResending, isSubmitting, submit, resend } = codeForm;

  return (
    <Form {...form}>
      <form
        aria-busy={isBusy}
        className="grid grid-cols-1 gap-4 max-sm:gap-3"
        noValidate
        onSubmit={submit}
      >
        <FormField
          control={form.control}
          name="code"
          render={({ field }) => (
            <FormItem className="grid-cols-1 gap-4 max-sm:gap-3">
              <FormDescription
                className="px-1 text-foreground [word-break:auto-phrase]"
                role="status"
              >
                {CODE_SENT_MESSAGE}
              </FormDescription>
              <CodeNotReceivedHelp />
              <Separator className="bg-foreground/30" />
              <div className="grid justify-items-start gap-2 max-sm:gap-1">
                <Button
                  className="-ml-2 hover:bg-foreground/10 dark:hover:bg-foreground/10"
                  disabled={isBusy}
                  onClick={onChangeEmail}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  <ArrowLeft aria-hidden="true" />
                  戻る
                </Button>
                <p className="px-1 text-sm font-medium break-all">{email}</p>
              </div>
              <div className="grid gap-2">
                <OneTimeCodeInput
                  codeForm={codeForm}
                  field={field}
                  labelClassName={LOGIN_LABEL_CLASS}
                  slotClassName={LOGIN_OTP_SLOT_CLASS}
                />
                <FailureAlert className={LOGIN_ALERT_CLASS} failure={failure} />
              </div>
            </FormItem>
          )}
        />
        <BusyButton
          busyLabel="確認しています"
          className={LOGIN_SUBMIT_CLASS}
          disabled={isResending}
          icon={LogIn}
          isBusy={isSubmitting}
          label="ログイン"
          type="submit"
        />
        <div className="grid max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:justify-center">
          <ResendCodeButton
            className="h-10 justify-self-center hover:bg-foreground/10 max-sm:px-2 max-sm:text-xs dark:hover:bg-foreground/10"
            disabled={isBusy}
            isResending={isResending}
            onResend={resend}
            sentAt={sentAt}
            size="default"
          />
          <SupportLink disabled={isBusy} onClick={onOpenSupport} />
        </div>
      </form>
    </Form>
  );
}
