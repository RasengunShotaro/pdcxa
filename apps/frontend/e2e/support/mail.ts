import * as v from "valibot";

export const mailSchema = v.object({
  to: v.string(),
  subject: v.string(),
  text: v.string(),
});

export type Mail = v.InferOutput<typeof mailSchema>;
