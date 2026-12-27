"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { ArrowDown, Mail } from "lucide-react";
import { type ReactNode, useEffect } from "react";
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
import { Input } from "@/components/ui/input";
import { BusyButton } from "@/feature/reverification/components/busy-button";
import { type EmailFormSchema, emailFormSchema } from "../types/profile-email";

interface EmailAddressFormProps {
  currentEmail: string | null;
  defaultEmail: string;
  feedback: ReactNode;
  onSubmit: (email: string) => Promise<void>;
  onCancel: () => void;
}

export function EmailAddressForm({
  currentEmail,
  defaultEmail,
  feedback,
  onSubmit,
  onCancel,
}: EmailAddressFormProps) {
  const form = useForm<EmailFormSchema>({
    resolver: standardSchemaResolver(emailFormSchema),
    defaultValues: { email: defaultEmail },
  });
  const { setFocus } = form;
  const { isSubmitting } = form.formState;

  useEffect(() => {
    setFocus("email");
  }, [setFocus]);

  return (
    <Form {...form}>
      <form
        aria-busy={isSubmitting}
        className="space-y-4"
        noValidate
        onSubmit={form.handleSubmit(({ email }) => onSubmit(email))}
      >
        {currentEmail ? (
          <div className="grid gap-2">
            <dl className="rounded-md bg-muted px-3 py-2">
              <dt className="text-sm text-muted-foreground">現在</dt>
              <dd className="text-base leading-normal break-all">
                {currentEmail}
              </dd>
            </dl>
            <ArrowDown
              aria-hidden="true"
              className="size-5 justify-self-center text-muted-foreground"
            />
          </div>
        ) : null}
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>新しいメールアドレス</FormLabel>
              <FormControl>
                <Input
                  autoCapitalize="none"
                  autoComplete="email"
                  placeholder="new@example.com"
                  spellCheck={false}
                  type="email"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                このメールアドレスに確認コードを送信します
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        {feedback}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
          <Button
            disabled={isSubmitting}
            onClick={onCancel}
            type="button"
            variant="ghost"
          >
            キャンセル
          </Button>
          <BusyButton
            busyLabel="確認コードを送信しています"
            icon={Mail}
            isBusy={isSubmitting}
            label="確認コードを送信する"
            type="submit"
          />
        </div>
      </form>
    </Form>
  );
}
