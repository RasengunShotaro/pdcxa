import * as v from "valibot";

const MAX_LENGTH = 30;

const REMOVED_CHARACTERS = /[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu;
const VISIBLE_CHARACTER = /[^\s\p{Cf}\p{Default_Ignorable_Code_Point}\u2800]/u;

const normalizeDisplayName = (displayName: string): string => {
  const normalized = displayName.replace(REMOVED_CHARACTERS, "").trim();
  return VISIBLE_CHARACTER.test(normalized) ? normalized : "";
};

export const nameFormSchema = v.object({
  displayName: v.pipe(
    v.string(),
    v.transform(normalizeDisplayName),
    v.minLength(1, "表示名を入力してください"),
    v.maxLength(MAX_LENGTH, `表示名は${MAX_LENGTH}文字以内で入力してください`),
  ),
});

export type NameFormSchema = v.InferOutput<typeof nameFormSchema>;
