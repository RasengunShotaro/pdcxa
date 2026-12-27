import { z } from "@hono/zod-openapi";

const お問い合わせ内容の上限 = 500;

const supportRequestExample = {
  email: "taro@example.com",
  message: "機種変更をして、メールが見られなくなりました。",
};

export const supportRequestSchema = z
  .object({
    email: z
      .string()
      .trim()
      .pipe(z.email())
      .openapi({ example: supportRequestExample.email }),
    message: z
      .string()
      .trim()
      .min(1)
      .max(お問い合わせ内容の上限)
      // zod の max は絵文字を 1 文字、画面側の valibot は 2 文字と数える
      .refine((message) => message.length <= お問い合わせ内容の上限)
      .openapi({ example: supportRequestExample.message }),
  })
  .openapi({ example: supportRequestExample });
