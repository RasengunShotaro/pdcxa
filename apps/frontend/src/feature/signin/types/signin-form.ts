import * as v from "valibot";

export const signinEmailSchema = v.object({
  email: v.pipe(v.string(), v.email("メールアドレスの形式が正しくありません")),
});

export type SigninEmailSchema = v.InferOutput<typeof signinEmailSchema>;

export const signinCodeSchema = v.object({
  code: v.pipe(
    v.string(),
    v.regex(/^\d{6}$/, "確認コードは6桁の数字で入力してください"),
  ),
});

export type SigninCodeSchema = v.InferOutput<typeof signinCodeSchema>;
