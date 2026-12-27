"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { Loader2, Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import type { SendCodeResult } from "@/lib/auth/sign-in-flow";
import { SIGNIN_FAILURE, type SigninFailure } from "../signin-messages";
import {
  type SigninEmailSchema,
  signinEmailSchema,
} from "../types/signin-form";
import { LoginFeedback } from "./login-feedback";
import {
  LOGIN_FIELD_CLASS,
  LOGIN_LABEL_CLASS,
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
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LOGIN_LABEL_CLASS}>
                メールアドレス
              </FormLabel>
              <FormControl>
                <Input
                  autoComplete="email"
                  className={LOGIN_FIELD_CLASS}
                  inputMode="email"
                  placeholder="abcde@example.com"
                  type="email"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <LoginFeedback failure={failure} />
        <Button
          className={isMainMethod ? LOGIN_SUBMIT_CLASS : LOGIN_SECONDARY_CLASS}
          disabled={isSubmitting || isDisabled}
          type="submit"
          variant={isMainMethod ? "default" : "outline"}
        >
          {isSubmitting ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : (
            <Mail aria-hidden="true" />
          )}
          {isSubmitting ? "送信しています" : "確認コードを受け取る"}
        </Button>
        <SupportLink
          disabled={isSubmitting}
          onClick={() => onOpenSupport(form.getValues("email"))}
        />
      </form>
    </Form>
  );
}
