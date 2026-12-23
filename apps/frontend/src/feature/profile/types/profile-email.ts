import * as v from "valibot";

export const emailFormSchema = v.object({
  email: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, "メールアドレスを入力してください"),
    v.email("メールアドレスの形式が正しくありません"),
  ),
});

export type EmailFormSchema = v.InferOutput<typeof emailFormSchema>;

export const emailCodeFormSchema = v.object({
  code: v.pipe(
    v.string(),
    v.regex(/^\d{6}$/, "確認コードは6桁の数字で入力してください"),
  ),
});

export type EmailCodeFormSchema = v.InferOutput<typeof emailCodeFormSchema>;
