import * as v from "valibot";

export const signinEmailSchema = v.object({
  email: v.pipe(v.string(), v.email("メールアドレスの形式が正しくありません")),
});

export type SigninEmailSchema = v.InferOutput<typeof signinEmailSchema>;
