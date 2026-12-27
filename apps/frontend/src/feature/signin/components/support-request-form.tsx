"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { ArrowLeft, Loader2, Send } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { SIGNIN_FAILURE, type SigninFailure } from "../signin-messages";
import {
  type SendSupportRequest,
  type SupportRequestSchema,
  supportRequestSchema,
} from "../types/support-request";
import { LoginFeedback } from "./login-feedback";
import {
  LOGIN_FIELD_CLASS,
  LOGIN_LABEL_CLASS,
  LOGIN_SUBMIT_CLASS,
  LOGIN_TEXTAREA_CLASS,
} from "./login-scene/login-field";

interface SupportRequestFormProps {
  defaultEmail: string;
  onSubmit: SendSupportRequest;
  onBack: () => void;
}

export function SupportRequestForm({
  defaultEmail,
  onSubmit,
  onBack,
}: SupportRequestFormProps) {
  const [failure, setFailure] = useState<SigninFailure | null>(null);
  const form = useForm<SupportRequestSchema>({
    resolver: standardSchemaResolver(supportRequestSchema),
    defaultValues: { email: defaultEmail, message: "" },
  });
  const { setFocus } = form;
  const { isSubmitting } = form.formState;
  const firstField = defaultEmail === "" ? "email" : "message";

  useEffect(() => {
    setFocus(firstField);
  }, [firstField, setFocus]);

  const send = async (values: SupportRequestSchema) => {
    setFailure(null);
    const result = await onSubmit(values);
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
        onSubmit={form.handleSubmit(send)}
      >
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LOGIN_LABEL_CLASS}>
                登録済みのメールアドレス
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
        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LOGIN_LABEL_CLASS}>
                お問い合わせ内容
              </FormLabel>
              <FormControl>
                <Textarea
                  className={LOGIN_TEXTAREA_CLASS}
                  placeholder="例: 機種変更をして、以前のメールを開けなくなりました"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <LoginFeedback failure={failure} />
        <Button
          className={LOGIN_SUBMIT_CLASS}
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : (
            <Send aria-hidden="true" />
          )}
          {isSubmitting ? "送信しています" : "問い合わせを送信する"}
        </Button>
        <Button
          className="h-10 justify-self-center hover:bg-foreground/10 dark:hover:bg-foreground/10"
          disabled={isSubmitting}
          onClick={onBack}
          type="button"
          variant="ghost"
        >
          <ArrowLeft aria-hidden="true" />
          戻る
        </Button>
      </form>
    </Form>
  );
}
