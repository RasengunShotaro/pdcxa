"use client";

import { ArrowLeft, Check, MailCheck } from "lucide-react";
import type { ReactNode } from "react";
import { BusyButton } from "@/components/elements/busy-button";
import { IconCircle } from "@/components/elements/icon-circle";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormDescription,
  FormField,
  FormItem,
} from "@/components/ui/form";
import { OneTimeCodeInput } from "@/feature/one-time-code/components/one-time-code-input";
import { ResendCodeButton } from "@/feature/one-time-code/components/resend-code-button";
import {
  type CodeSubmitOutcome,
  useOneTimeCodeForm,
} from "@/feature/one-time-code/use-one-time-code-form";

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
  const codeForm = useOneTimeCodeForm({ onSubmit, onResend });
  const { form, isBusy, isResending, isSubmitting, submit, resend } = codeForm;

  return (
    <Form {...form}>
      <form
        aria-busy={isBusy}
        className="space-y-5"
        noValidate
        onSubmit={submit}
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
          render={({ field }) => (
            <FormItem>
              <OneTimeCodeInput codeForm={codeForm} field={field} />
              {feedback}
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <FormDescription>メールに届いた6桁の数字</FormDescription>
                <ResendCodeButton
                  className="ml-auto"
                  disabled={isBusy}
                  isResending={isResending}
                  key={sentAt}
                  onResend={resend}
                  sentAt={sentAt}
                />
              </div>
            </FormItem>
          )}
        />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between sm:gap-3">
          <Button
            disabled={isBusy}
            onClick={onBack}
            type="button"
            variant="ghost"
          >
            <ArrowLeft aria-hidden="true" />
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
