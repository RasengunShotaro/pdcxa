import * as v from "valibot";

const MAX_LENGTH = 30;

export const nameFormSchema = v.object({
  displayName: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, "表示名を入力してください"),
    v.maxLength(MAX_LENGTH, `表示名は${MAX_LENGTH}文字以内で入力してください`),
  ),
});

export type NameFormSchema = v.InferOutput<typeof nameFormSchema>;
