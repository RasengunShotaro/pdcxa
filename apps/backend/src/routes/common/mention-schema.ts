import { z } from "@hono/zod-openapi";

export const mentionExample = { handle: "taro", userId: "user_2def" };
export const mentionSchema = z
  .object({
    handle: z.string().openapi({ example: mentionExample.handle }),
    userId: z.string().openapi({ example: mentionExample.userId }),
  })
  .openapi({ example: mentionExample });
