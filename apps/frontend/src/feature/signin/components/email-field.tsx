"use client";

import { useFormContext } from "react-hook-form";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  LOGIN_FIELD_CLASS,
  LOGIN_LABEL_CLASS,
} from "./login-scene/login-field";

interface EmailFieldProps {
  label: string;
}

export function EmailField({ label }: EmailFieldProps) {
  const { control } = useFormContext<{ email: string }>();

  return (
    <FormField
      control={control}
      name="email"
      render={({ field }) => (
        <FormItem>
          <FormLabel className={LOGIN_LABEL_CLASS}>{label}</FormLabel>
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
  );
}
