import * as v from "valibot";
import { handleFormSchema } from "@/feature/profile/types/profile-handle";
import { nameFormSchema } from "@/feature/profile/types/profile-name";
import { USER_NAME_PATTERN } from "../user-name-rules";

export const USER_NAME_RULE_MESSAGE =
  "IDは半角英数字と「-」「_」を使い、4〜64文字で入力してください";

export const signupFormSchema = v.object({
  firstName: v.pipe(v.string(), v.trim(), nameFormSchema.entries.firstName),
  lastName: v.pipe(v.string(), v.trim(), nameFormSchema.entries.lastName),
  userName: v.pipe(
    handleFormSchema.entries.handle,
    v.regex(USER_NAME_PATTERN, USER_NAME_RULE_MESSAGE),
  ),
});

export type SignupFormSchema = v.InferOutput<typeof signupFormSchema>;
