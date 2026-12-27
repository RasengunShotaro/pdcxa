"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { Check } from "lucide-react";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  ActionFeedback,
  type ActionFeedbackState,
} from "@/feature/reverification/components/action-feedback";
import { BusyButton } from "@/feature/reverification/components/busy-button";
import { type NameFormSchema, nameFormSchema } from "../types/profile-name";

interface ProfileNameFieldProps {
  defaultValues: NameFormSchema;
  onSubmit: (value: NameFormSchema) => Promise<void>;
}

const CHANGED_MESSAGE = "表示名を変更しました";
const FAILED_MESSAGE =
  "表示名の変更に失敗しました。時間をおいて再試行してください。";

export function ProfileNameField({
  defaultValues,
  onSubmit,
}: ProfileNameFieldProps) {
  const [feedback, setFeedback] = useState<ActionFeedbackState>({
    kind: "none",
  });

  const form = useForm<NameFormSchema>({
    resolver: standardSchemaResolver(nameFormSchema),
    defaultValues,
  });

  const { isDirty, isSubmitting } = form.formState;
  const saveHintId = useId();

  const handleSubmit = async (value: NameFormSchema) => {
    setFeedback({ kind: "none" });
    try {
      await onSubmit(value);
      form.reset(value);
      setFeedback({ kind: "success", message: CHANGED_MESSAGE });
      toast.success(CHANGED_MESSAGE);
    } catch {
      setFeedback({ kind: "error", message: FAILED_MESSAGE });
      toast.error("表示名の変更に失敗しました");
    }
  };

  return (
    <Form {...form}>
      <form className="space-y-4" onSubmit={form.handleSubmit(handleSubmit)}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="firstName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>表示名（前）</FormLabel>
                <FormControl>
                  <Input placeholder="太郎" {...field} />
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
                <FormLabel>表示名（後）</FormLabel>
                <FormControl>
                  <Input placeholder="山田" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <ActionFeedback feedback={feedback} />

        <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
          {isDirty ? null : (
            <p className="text-sm text-muted-foreground" id={saveHintId}>
              表示名を変更すると保存できます
            </p>
          )}
          <BusyButton
            aria-describedby={isDirty ? undefined : saveHintId}
            busyLabel="保存しています"
            disabled={!isDirty}
            icon={Check}
            isBusy={isSubmitting}
            label="保存する"
            type="submit"
          />
        </div>
      </form>
    </Form>
  );
}
