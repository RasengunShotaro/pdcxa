"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import type { LucideIcon } from "lucide-react";
import { type ReactNode, useEffect } from "react";
import { useForm } from "react-hook-form";
import * as v from "valibot";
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
import { BusyButton } from "@/feature/reverification/components/busy-button";

const passkeyNameSchema = v.object({
  name: v.pipe(v.string(), v.trim(), v.minLength(1, "名前を入力してください")),
});

type PasskeyNameSchema = v.InferOutput<typeof passkeyNameSchema>;

interface PasskeySectionNameFormProps {
  defaultName: string;
  submitIcon: LucideIcon;
  submitLabel: string;
  busyLabel: string;
  feedback: ReactNode;
  onSubmit: (name: string) => Promise<void>;
  onCancel: () => void;
}

export function PasskeySectionNameForm({
  defaultName,
  submitIcon,
  submitLabel,
  busyLabel,
  feedback,
  onSubmit,
  onCancel,
}: PasskeySectionNameFormProps) {
  const form = useForm<PasskeyNameSchema>({
    resolver: standardSchemaResolver(passkeyNameSchema),
    defaultValues: { name: defaultName },
  });
  const { setFocus } = form;
  const { isSubmitting } = form.formState;

  useEffect(() => {
    setFocus("name", { shouldSelect: true });
  }, [setFocus]);

  return (
    <Form {...form}>
      <form
        aria-busy={isSubmitting}
        className="space-y-4 text-left"
        noValidate
        onSubmit={form.handleSubmit(({ name }) => onSubmit(name))}
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>パスキーの名前</FormLabel>
              <FormControl>
                <Input
                  autoComplete="off"
                  placeholder="Mac の Chrome"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {feedback}
        <div className="flex flex-wrap justify-end gap-3">
          <Button
            disabled={isSubmitting}
            onClick={onCancel}
            type="button"
            variant="ghost"
          >
            キャンセル
          </Button>
          <BusyButton
            busyLabel={busyLabel}
            icon={submitIcon}
            isBusy={isSubmitting}
            label={submitLabel}
            type="submit"
          />
        </div>
      </form>
    </Form>
  );
}
