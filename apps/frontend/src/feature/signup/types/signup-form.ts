import * as v from "valibot";
import { createHandleFormSchema } from "@/feature/profile/types/profile-handle";
import { nameFormSchema } from "@/feature/profile/types/profile-name";

export const signupFormSchema = v.object({
  firstName: v.pipe(v.string(), v.trim(), nameFormSchema.entries.firstName),
  lastName: v.pipe(v.string(), v.trim(), nameFormSchema.entries.lastName),
  userName: createHandleFormSchema("").entries.handle,
});

export type SignupFormSchema = v.InferOutput<typeof signupFormSchema>;
