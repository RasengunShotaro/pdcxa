"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { Check, Loader2, RotateCw } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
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
  type EmailCodeFormSchema,
  emailCodeFormSchema,
} from "../types/profile-email";
import { EmailSummary } from "./email-summary";

interface EmailCodeFormProps {
  email: string;
  feedback: ReactNode;
  onSubmit: (code: string) => Promise<void>;
  onResend: () => Promise<void>;
  onCancel: () => void;
}

export function EmailCodeForm({
  email,
  feedback,
  onSubmit,
  onResend,
  onCancel,
}: EmailCodeFormProps) {
  const [isResending, setIsResending] = useState(false);
  const form = useForm<EmailCodeFormSchema>({
    resolver: standardSchemaResolver(emailCodeFormSchema),
    defaultValues: { code: "" },
  });
  const { setFocus } = form;
  const { isSubmitting } = form.formState;
  const isBusy = isSubmitting || isResending;

  useEffect(() => {
    setFocus("code");
  }, [setFocus]);

  const handleResend = async () => {
    setIsResending(true);
    form.reset();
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
        className="space-y-4"
        noValidate
        onSubmit={form.handleSubmit(({ code }) => onSubmit(code))}
      >
        <EmailSummary email={email} label="送信先" />
        <FormField
          control={form.control}
          name="code"
          render={({ field }) => (
            <FormItem>
              <FormLabel>確認コード</FormLabel>
              <FormControl>
                <InputOTP maxLength={6} {...field}>
                  <InputOTPGroup className="w-full">
                    <InputOTPSlot className="h-11 flex-1 text-base" index={0} />
                    <InputOTPSlot className="h-11 flex-1 text-base" index={1} />
                    <InputOTPSlot className="h-11 flex-1 text-base" index={2} />
                    <InputOTPSlot className="h-11 flex-1 text-base" index={3} />
                    <InputOTPSlot className="h-11 flex-1 text-base" index={4} />
                    <InputOTPSlot className="h-11 flex-1 text-base" index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </FormControl>
              <div className="flex items-center justify-between gap-3">
                <FormDescription>届いた6桁のコードを入力</FormDescription>
                <Button
                  disabled={isBusy}
                  onClick={handleResend}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  {isResending ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <RotateCw />
                  )}
                  再送する
                </Button>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
        {feedback}
        <div className="flex justify-end gap-3">
          <Button
            disabled={isBusy}
            onClick={onCancel}
            type="button"
            variant="outline"
          >
            やめる
          </Button>
          <Button disabled={isBusy} type="submit">
            {isSubmitting ? <Loader2 className="animate-spin" /> : <Check />}
            変更する
          </Button>
        </div>
      </form>
    </Form>
  );
}
