import * as v from "valibot";
import { createHandleFormSchema } from "@/feature/profile/types/profile-handle";
import { nameFormSchema } from "@/feature/profile/types/profile-name";

export const signupFormSchema = v.object({
  displayName: nameFormSchema.entries.displayName,
  userName: createHandleFormSchema("").entries.handle,
});

export type SignupFormSchema = v.InferOutput<typeof signupFormSchema>;
