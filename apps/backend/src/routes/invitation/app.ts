import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { Effect } from "effect";
import { AuthContext } from "#/domain/auth/principal";
import { 秘密を伏せる } from "#/domain/redaction";
import { APIの要求の接続元 } from "#/infrastructure/auth/plugins/request-source";
import { runtime } from "#/infrastructure/runtime";
import { 招待を作成する } from "#/services/invitation/create-invitation";
import { jsonContent, messageSchema } from "../common/openapi";
import { createInvitationSchema } from "./schema";

const 上限を超えたメッセージ =
  "招待メールの送信が続いたため、受け付けられません";
const 送信できないメッセージ = "招待メールを送信できませんでした";

const createInvitationRoute = createRoute({
  operationId: "createInvitation",
  method: "post",
  path: "/create",
  request: {
    body: {
      required: true,
      content: { "application/json": { schema: createInvitationSchema } },
    },
  },
  responses: {
    200: jsonContent(messageSchema("招待を作成しました"), "作成成功"),
    400: { description: "メールアドレスの形が正しくない" },
    429: jsonContent(
      messageSchema(上限を超えたメッセージ),
      "招待メールの送信の上限を超えた",
    ),
    502: jsonContent(
      messageSchema(送信できないメッセージ),
      "招待メールを送信できない",
    ),
  },
});

export const invitationApp = new OpenAPIHono().openapi(
  createInvitationRoute,
  async (c) => {
    const { emailAddress } = c.req.valid("json");

    return runtime.runPromise(
      招待を作成する({
        emailAddress,
        source: APIの要求の接続元(c.req.raw.headers),
      }).pipe(
        Effect.map(() => c.json({ message: "招待を作成しました" }, 200)),
        Effect.tapError((error) =>
          Effect.logError(
            `招待を作成できない: ${error._tag} ${秘密を伏せる(error.message)}`,
          ),
        ),
        Effect.catchTags({
          MailQuotaExceededError: () =>
            Effect.succeed(c.json({ message: 上限を超えたメッセージ }, 429)),
          TooManyMailRequestsError: () =>
            Effect.succeed(c.json({ message: 上限を超えたメッセージ }, 429)),
          MailSendError: () =>
            Effect.succeed(c.json({ message: 送信できないメッセージ }, 502)),
        }),
        Effect.provideService(AuthContext, { userId: c.get("userId") }),
      ),
    );
  },
);
