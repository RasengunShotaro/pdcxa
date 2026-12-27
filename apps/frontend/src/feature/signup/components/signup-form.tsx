"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { Check, Loader2, Mail, TriangleAlert } from "lucide-react";
import { m } from "motion/react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { IconCircle } from "@/components/elements/icon-circle";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { USER_NAME_RULE_MESSAGE } from "@/feature/profile/types/profile-handle";
import {
  LOGIN_ALERT_CLASS,
  LOGIN_FIELD_CLASS,
  LOGIN_LABEL_CLASS,
  LOGIN_SUBMIT_CLASS,
} from "@/feature/signin/components/login-scene/login-field";
import { cn } from "@/lib/utils";
import type { AcceptInvitationResult, SignupProfile } from "../invitation";
import { type SignupFormSchema, signupFormSchema } from "../types/signup-form";
import { UserNameRules } from "./user-name-rules";

interface SignupFormProps {
  email: string;
  onSubmit: (profile: SignupProfile) => Promise<AcceptInvitationResult>;
}

type RetryableReason = "offline" | "unknown";

const RETRYABLE_MESSAGE: Record<RetryableReason, string> = {
  offline:
    "通信できませんでした。インターネットの接続を確認して、もう一度お試しください。",
  unknown: "登録に失敗しました。時間をおいて再試行してください。",
};

const RETRYABLE_TOAST: Record<RetryableReason, string> = {
  offline: "通信できませんでした",
  unknown: "登録に失敗しました",
};

const USER_NAME_TAKEN_MESSAGE =
  "このIDは既に使われています。別のIDを入力してください。";

interface SubmitLabelProps {
  isSubmitting: boolean;
  isAccepted: boolean;
}

function SubmitLabel({ isSubmitting, isAccepted }: SubmitLabelProps) {
  if (isAccepted) {
    return (
      <>
        <m.span
          animate={{ opacity: 1, scale: 1 }}
          className="inline-flex"
          initial={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: 0.3, ease: [0, 0, 0.2, 1] }}
        >
          <Check aria-hidden="true" className="size-4" />
        </m.span>
        登録しました
      </>
    );
  }
  if (isSubmitting) {
    return (
      <>
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
        登録しています
      </>
    );
  }
  return (
    <>
      <Check aria-hidden="true" className="size-4" />
      登録する
    </>
  );
}

export function SignupForm({ email, onSubmit }: SignupFormProps) {
  const [failure, setFailure] = useState<RetryableReason | null>(null);
  const [isAccepted, setIsAccepted] = useState(false);

  const form = useForm<SignupFormSchema>({
    resolver: standardSchemaResolver(signupFormSchema),
    defaultValues: { firstName: "", lastName: "", userName: "" },
  });
  const { isSubmitting } = form.formState;
  const { setFocus } = form;

  useEffect(() => {
    setFocus("firstName");
  }, [setFocus]);

  const showUserNameError = (message: string) =>
    form.setError("userName", { message }, { shouldFocus: true });

  const handleSubmit = async (profile: SignupFormSchema) => {
    setFailure(null);
    const result = await onSubmit(profile);
    if (result.ok) {
      setIsAccepted(true);
      return;
    }
    switch (result.reason) {
      case "userNameTaken":
        showUserNameError(USER_NAME_TAKEN_MESSAGE);
        return;
      case "invalidProfile":
        showUserNameError(USER_NAME_RULE_MESSAGE);
        return;
      case "offline":
      case "unknown":
        setFailure(result.reason);
        toast.error(RETRYABLE_TOAST[result.reason]);
        return;
      case "invalidInvitation":
      case "alreadyRegistered":
        return;
    }
  };

  return (
    <Form {...form}>
      <form
        aria-busy={isSubmitting}
        className="grid gap-4"
        noValidate
        onSubmit={form.handleSubmit(handleSubmit)}
      >
        <dl className="flex items-center gap-3 px-1">
          <IconCircle icon={Mail} size="small" />
          <div className="min-w-0">
            <dt className="text-xs">招待されたメールアドレス</dt>
            <dd className="text-sm font-medium break-all">{email}</dd>
          </div>
        </dl>

        <div className="grid grid-cols-2 items-start gap-3">
          <FormField
            control={form.control}
            name="firstName"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LOGIN_LABEL_CLASS}>
                  表示名（前）
                </FormLabel>
                <FormControl>
                  <Input
                    autoComplete="given-name"
                    className={LOGIN_FIELD_CLASS}
                    placeholder="太郎"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="lastName"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LOGIN_LABEL_CLASS}>
                  表示名（後）
                </FormLabel>
                <FormControl>
                  <Input
                    autoComplete="family-name"
                    className={LOGIN_FIELD_CLASS}
                    placeholder="山田"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="userName"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LOGIN_LABEL_CLASS}>ID</FormLabel>
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 z-10 -translate-y-1/2 text-foreground/70"
                >
                  @
                </span>
                <FormControl>
                  <Input
                    autoCapitalize="none"
                    autoComplete="username"
                    className={cn(LOGIN_FIELD_CLASS, "pl-8")}
                    placeholder="pdcxa"
                    spellCheck={false}
                    {...field}
                  />
                </FormControl>
              </div>
              <FormMessage className="px-1" />
              <UserNameRules userName={field.value} />
            </FormItem>
          )}
        />

        {failure ? (
          <m.div
            animate={{ opacity: 1 }}
            initial={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0, 0, 0.2, 1] }}
          >
            <Alert className={LOGIN_ALERT_CLASS} variant="destructive">
              <TriangleAlert />
              <AlertDescription>{RETRYABLE_MESSAGE[failure]}</AlertDescription>
            </Alert>
          </m.div>
        ) : null}

        <Button
          className={LOGIN_SUBMIT_CLASS}
          disabled={isSubmitting || isAccepted}
          type="submit"
        >
          <SubmitLabel isAccepted={isAccepted} isSubmitting={isSubmitting} />
        </Button>
      </form>
    </Form>
  );
}
