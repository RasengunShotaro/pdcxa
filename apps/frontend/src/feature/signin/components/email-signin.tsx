"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FailureAlert } from "@/components/elements/action-feedback";
import { BusyButton } from "@/components/elements/busy-button";
import { Form } from "@/components/ui/form";
import type { SendCodeResult } from "@/lib/auth/sign-in-flow";
import { SIGNIN_FAILURE, type SigninFailure } from "../signin-messages";
import {
  type SigninEmailSchema,
  signinEmailSchema,
} from "../types/signin-form";
import { EmailField } from "./email-field";
import {
  LOGIN_ALERT_CLASS,
  LOGIN_SECONDARY_CLASS,
  LOGIN_SUBMIT_CLASS,
} from "./login-scene/login-field";
import { SupportLink } from "./support-link";

interface EmailSignInProps {
  defaultEmail: string;
  isMainMethod: boolean;
  isDisabled: boolean;
  shouldFocus: boolean;
  onSendCode: (email: string) => Promise<SendCodeResult>;
  onOpenSupport: (email: string) => void;
}

export function EmailSignIn({
  defaultEmail,
  isMainMethod,
  isDisabled,
  shouldFocus,
  onSendCode,
  onOpenSupport,
}: EmailSignInProps) {
  const [failure, setFailure] = useState<SigninFailure | null>(null);
  const form = useForm<SigninEmailSchema>({
    resolver: standardSchemaResolver(signinEmailSchema),
    defaultValues: { email: defaultEmail },
  });
  const { setFocus } = form;
  const { isSubmitting } = form.formState;

  useEffect(() => {
    if (shouldFocus) setFocus("email");
  }, [shouldFocus, setFocus]);

  const sendCode = async ({ email }: SigninEmailSchema) => {
    setFailure(null);
    const result = await onSendCode(email);
    if (result.ok) return;
    const failed = SIGNIN_FAILURE[result.reason];
    setFailure(failed);
    toast.warning(failed.message);
  };

  return (
    <Form {...form}>
      <form
        aria-busy={isSubmitting}
        className="grid gap-4"
        noValidate
        onSubmit={form.handleSubmit(sendCode)}
      >
        <EmailField label="メールアドレス" />
        <FailureAlert className={LOGIN_ALERT_CLASS} failure={failure} />
        <BusyButton
          busyLabel="送信しています"
          icon={Mail}
          isBusy={isSubmitting}
          label="確認コードを受け取る"
          className={isMainMethod ? LOGIN_SUBMIT_CLASS : LOGIN_SECONDARY_CLASS}
          disabled={isDisabled}
          type="submit"
          variant={isMainMethod ? "default" : "outline"}
        />
        <SupportLink
          disabled={isSubmitting}
          onClick={() => onOpenSupport(form.getValues("email"))}
        />
      </form>
    </Form>
  );
}
