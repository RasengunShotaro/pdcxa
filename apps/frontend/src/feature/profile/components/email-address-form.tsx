"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { BusyButton } from "@/feature/reverification/components/busy-button";
import { type EmailFormSchema, emailFormSchema } from "../types/profile-email";

interface EmailAddressFormProps {
  defaultEmail: string;
  feedback: ReactNode;
  onSubmit: (email: string) => Promise<void>;
}

export function EmailAddressForm({
  defaultEmail,
  feedback,
  onSubmit,
}: EmailAddressFormProps) {
  const form = useForm<EmailFormSchema>({
    resolver: standardSchemaResolver(emailFormSchema),
    defaultValues: { email: defaultEmail },
  });
  const { isSubmitting } = form.formState;

  return (
    <Form {...form}>
      <form
        aria-busy={isSubmitting}
        className="space-y-4"
        noValidate
        onSubmit={form.handleSubmit(({ email }) => onSubmit(email))}
      >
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
              <FormMessage />
            </FormItem>
          )}
        />
        {feedback}
        <div className="flex justify-end">
          <BusyButton
            busyLabel="確認コードを送信しています"
            icon={ArrowRight}
            isBusy={isSubmitting}
            label="確認コードを送信する"
            type="submit"
          />
        </div>
      </form>
    </Form>
  );
}
