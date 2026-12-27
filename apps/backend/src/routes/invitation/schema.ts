import { z } from "@hono/zod-openapi";

export const createInvitationSchema = z.object({
  emailAddress: z
    .string()
    .trim()
    .pipe(z.email())
    .openapi({ example: "invitee@example.com" }),
});
