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
import type {
  UpdateProfileHandleFailureReason,
  UpdateProfileHandleResult,
} from "@/lib/auth/use-update-profile";
import {
  createHandleFormSchema,
  type HandleFormSchema,
} from "../types/profile-handle";

interface ProfileHandleFieldProps {
  defaultValues: HandleFormSchema;
  onSubmit: (handle: string) => Promise<UpdateProfileHandleResult>;
}

const CHANGED_MESSAGE = "IDを変更しました";

const ALERT_MESSAGE: Record<UpdateProfileHandleFailureReason, string> = {
  taken: "このIDは既に使われています。別のIDを入力してください。",
  unknown: "IDの変更に失敗しました。時間をおいて再試行してください。",
};

const TOAST_MESSAGE: Record<UpdateProfileHandleFailureReason, string> = {
  taken: "このIDは既に使われています",
  unknown: "IDの変更に失敗しました",
};

export function ProfileHandleField({
  defaultValues,
  onSubmit,
}: ProfileHandleFieldProps) {
  const [feedback, setFeedback] = useState<ActionFeedbackState>({
    kind: "none",
  });

  const form = useForm<HandleFormSchema>({
    resolver: standardSchemaResolver(
      createHandleFormSchema(defaultValues.handle),
    ),
    defaultValues,
  });

  const { isDirty, isSubmitting } = form.formState;
  const saveHintId = useId();

  const showFailure = (reason: UpdateProfileHandleFailureReason) => {
    setFeedback({ kind: "error", message: ALERT_MESSAGE[reason] });
    toast.error(TOAST_MESSAGE[reason]);
  };

  const handleSubmit = async (value: HandleFormSchema) => {
    setFeedback({ kind: "none" });
    try {
      const result = await onSubmit(value.handle);
      if (!result.ok) {
        showFailure(result.reason);
        return;
      }
      form.reset(value);
      setFeedback({ kind: "success", message: CHANGED_MESSAGE });
      toast.success(CHANGED_MESSAGE);
    } catch {
      showFailure("unknown");
    }
  };

  return (
    <Form {...form}>
      <form className="space-y-4" onSubmit={form.handleSubmit(handleSubmit)}>
        <FormField
          control={form.control}
          name="handle"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="sr-only">ID</FormLabel>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  @
                </span>
                <FormControl>
                  <Input
                    autoCapitalize="none"
                    autoComplete="off"
                    className="pl-7"
                    placeholder="pdcxa"
                    spellCheck={false}
                    {...field}
                  />
                </FormControl>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <ActionFeedback feedback={feedback} />

        <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
          {isDirty ? null : (
            <p className="text-sm text-muted-foreground" id={saveHintId}>
              IDを変更すると保存できます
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
