"use client";

import { m } from "motion/react";
import type { ControllerRenderProps } from "react-hook-form";
import { EASE_IN_OUT, SLOW_SECONDS } from "@/components/elements/motion-timing";
import { FormControl, FormLabel, FormMessage } from "@/components/ui/form";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { cn } from "@/lib/utils";
import type { OneTimeCodeSchema } from "../one-time-code";
import type { OneTimeCodeFormState } from "../use-one-time-code-form";

interface OneTimeCodeInputProps {
  codeForm: OneTimeCodeFormState;
  field: ControllerRenderProps<OneTimeCodeSchema, "code">;
  labelClassName?: string;
  slotClassName?: string;
}

const SLOT_INDEXES = [0, 1, 2, 3, 4, 5] as const;

export function OneTimeCodeInput({
  codeForm,
  field,
  labelClassName,
  slotClassName,
}: OneTimeCodeInputProps) {
  const isInvalid =
    codeForm.isRejected || codeForm.form.formState.errors.code !== undefined;

  return (
    <>
      <FormLabel className={labelClassName}>確認コード</FormLabel>
      <m.div
        animate={{ x: codeForm.isShaking ? [0, -4, 4, -4, 4, 0] : 0 }}
        onAnimationComplete={codeForm.stopShaking}
        transition={{ duration: SLOW_SECONDS, ease: EASE_IN_OUT }}
      >
        <FormControl>
          <InputOTP
            aria-invalid={isInvalid}
            autoComplete="one-time-code"
            maxLength={SLOT_INDEXES.length}
            pasteTransformer={(pasted) => pasted.replace(/\D/g, "")}
            {...field}
            onChange={(code) => {
              codeForm.clearRejection();
              field.onChange(code);
            }}
            onComplete={() => {
              if (!codeForm.isBusy) {
                void codeForm.submit();
              }
            }}
          >
            <InputOTPGroup className="w-full">
              {SLOT_INDEXES.map((index) => (
                <InputOTPSlot
                  aria-invalid={isInvalid}
                  className={cn(
                    "h-12 flex-1 text-lg font-medium tabular-nums",
                    slotClassName,
                  )}
                  index={index}
                  key={index}
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </FormControl>
      </m.div>
      <FormMessage />
    </>
  );
}
