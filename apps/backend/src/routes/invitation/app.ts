import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { Effect } from "effect";
import { AuthContext } from "#/domain/auth/principal";
import { 秘密を伏せる } from "#/domain/redaction";
import { APIの要求の接続元 } from "#/infrastructure/auth/plugins/request-source";
import { runtime } from "#/infrastructure/runtime";
import { 招待を作成する } from "#/services/invitation/create-invitation";
import { jsonContent, messageSchema } from "../common/openapi";
import { createInvitationSchema } from "./schema";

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
        Effect.provideService(AuthContext, { userId: c.get("userId") }),
      ),
    );
  },
);
