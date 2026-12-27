import { z } from "@hono/zod-openapi";

export const userDetailQuerySchema = z.object({
  userName: z.string().openapi({ example: "taro" }),
});

export const userDetailsQuerySchema = z.object({
  userIds: z
    .preprocess(
      (value) =>
        value === undefined || Array.isArray(value)
          ? value
          : String(value).split(","),
      z.array(z.string()),
    )
    .openapi({ example: ["user_2abc", "user_2def"] }),
});

const userDetailExample = {
  id: "user_2abc",
  displayName: "太郎 田中" as string | null,
  imageUrl: "/api/avatar/0f3c.jpg",
  userName: "taro" as string | null,
  badges: ["originator"],
};

export const userDetailSchema = z
  .object({
    id: z.string().openapi({ example: userDetailExample.id }),
    displayName: z
      .string()
      .nullable()
      .openapi({ example: userDetailExample.displayName }),
    imageUrl: z
      .string()
      .nullable()
      .openapi({ example: userDetailExample.imageUrl }),
    userName: z
      .string()
      .nullable()
      .openapi({ example: userDetailExample.userName }),
    badges: z.array(z.string()).openapi({ example: userDetailExample.badges }),
  })
  .openapi({ example: userDetailExample });

export const userDetailsSchema = z
  .array(userDetailSchema)
  .openapi({ example: [userDetailExample] });

export const searchUsersQuerySchema = z.object({
  q: z.string().trim().min(1).max(64).openapi({ example: "taro" }),
});

const mentionCandidateExample = {
  id: "user_2abc",
  displayName: "太郎 田中" as string | null,
  imageUrl: "/api/avatar/0f3c.jpg",
  userName: "taro",
};

const mentionCandidateSchema = z
  .object({
    id: z.string().openapi({ example: mentionCandidateExample.id }),
    displayName: z
      .string()
      .nullable()
      .openapi({ example: mentionCandidateExample.displayName }),
    imageUrl: z
      .string()
      .nullable()
      .openapi({ example: mentionCandidateExample.imageUrl }),
    userName: z.string().openapi({ example: mentionCandidateExample.userName }),
  })
  .openapi({ example: mentionCandidateExample });

export const mentionCandidatesSchema = z
  .array(mentionCandidateSchema)
  .max(6)
  .openapi({ example: [mentionCandidateExample] });
