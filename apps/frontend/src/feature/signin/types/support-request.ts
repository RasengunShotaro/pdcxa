import * as v from "valibot";

export const supportRequestSchema = v.object({
  email: v.pipe(v.string(), v.email("メールアドレスの形式が正しくありません")),
  message: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, "ひとことを入力してください"),
    v.maxLength(500, "ひとことは500文字以内で入力してください"),
  ),
});

export type SupportRequestSchema = v.InferOutput<typeof supportRequestSchema>;

export type SendSupportRequestResult =
  | { ok: true }
  | { ok: false; reason: "tooMany" | "offline" | "unknown" };

export type SendSupportRequest = (
  input: SupportRequestSchema,
) => Promise<SendSupportRequestResult>;
