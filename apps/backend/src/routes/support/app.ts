import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { Cause, Effect } from "effect";
import { 秘密を伏せる } from "#/infrastructure/auth/auth-log";
import { 接続元を決める } from "#/infrastructure/auth/plugins/request-source";
import { runtime } from "#/infrastructure/runtime";
import { 応答の後の預け先 } from "#/lib/execution-context";
import { お問い合わせを運営に知らせる } from "#/services/support/send-support-request";
import { supportRequestSchema } from "./schema";

const sendSupportRequestRoute = createRoute({
  operationId: "sendSupportRequest",
  method: "post",
  path: "/request",
  request: {
    body: {
      required: true,
      content: { "application/json": { schema: supportRequestSchema } },
    },
  },
  responses: {
    204: {
      description:
        "受け付けた。登録の有無、上限の超過、送信の失敗では応答を変えない",
    },
    400: { description: "入力の形が正しくない" },
  },
});

export const supportApp = new OpenAPIHono().openapi(
  sendSupportRequestRoute,
  (c) => {
    const { email, message } = c.req.valid("json");

    応答の後の預け先(c)(
      runtime.runPromise(
        お問い合わせを運営に知らせる({
          address: email,
          source: 接続元を決める({
            headers: c.req.raw.headers,
            options: {
              advanced: {
                ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
              },
            },
          }),
          お問い合わせ内容: message,
        }).pipe(
          Effect.catchCause((cause) =>
            Effect.logError(
              `窓口のお問い合わせを処理できない: ${秘密を伏せる(Cause.pretty(cause))}`,
            ),
          ),
        ),
      ),
    );

    return c.body(null, 204);
  },
);
