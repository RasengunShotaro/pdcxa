"use client";

import { useQueryClient } from "@tanstack/react-query";
import { type Control, useController } from "react-hook-form";
import { MentionTextarea } from "@/feature/mention/components/mention-textarea";
import { pdListQueryOptions } from "@/hooks/use-pd";
import { cn } from "@/lib/utils";
import {
  type ComposerSchema,
  counterAnnouncement,
  isContentOverLimit,
  MAX_CONTENT_LENGTH,
  remainingChars,
} from "./composer-schema";

interface ComposerContentFieldProps {
  control: Control<ComposerSchema>;
  disabled?: boolean;
}

export function ComposerContentField({
  control,
  disabled,
}: ComposerContentFieldProps) {
  const {
    field,
    fieldState: { error },
  } = useController({ control, name: "content" });

  const queryClient = useQueryClient();
  const timeline = queryClient.getQueryData(pdListQueryOptions({}).queryKey);
  const suggestedUsers =
    timeline?.pages.flatMap((page) => page.items.map((pd) => pd.userDetail)) ??
    [];

  const { onChange, value: _value, ...fieldProps } = field;
  const content = field.value ?? "";
  const remaining = remainingChars(content);
  const overLimit = isContentOverLimit(content);

  return (
    <div className="space-y-2">
      <label className="sr-only" htmlFor="pd-composer-content">
        PDの本文
      </label>
      <MentionTextarea
        {...fieldProps}
        appearance="field"
        aria-describedby="pd-composer-counter"
        aria-invalid={error !== undefined || overLimit}
        className="min-h-32 resize-none text-base"
        disabled={disabled}
        id="pd-composer-content"
        onValueChange={onChange}
        placeholder="いま考えていること・気づいたことを書いてみよう"
        side="bottom"
        suggestedUsers={suggestedUsers}
        value={content}
      />
      <div className="flex items-center justify-between">
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error.message}
          </p>
        ) : (
          <span aria-hidden="true" />
        )}
        <span aria-live="polite" className="sr-only">
          {counterAnnouncement(content)}
        </span>
        <span
          className={cn(
            "shrink-0 text-sm tabular-nums",
            overLimit
              ? "font-medium text-destructive"
              : "text-muted-foreground",
          )}
          id="pd-composer-counter"
        >
          残り {remaining} / {MAX_CONTENT_LENGTH}
        </span>
      </div>
    </div>
  );
}
