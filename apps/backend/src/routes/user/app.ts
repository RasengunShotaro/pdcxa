import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { Effect } from "effect";
import { AuthContext } from "#/domain/auth/principal";
import { ClerkClientPort } from "#/domain/clerk/client";
import { UserDirectory } from "#/domain/user/service";
import { runtime } from "#/infrastructure/runtime";
import { メンション候補を探す } from "#/services/mention/search-candidates";
import { jsonContent, messageSchema } from "../common/openapi";
import {
  mentionCandidatesSchema,
  searchUsersQuerySchema,
  userDetailQuerySchema,
  userDetailSchema,
  userDetailsQuerySchema,
  userDetailsSchema,
} from "./schema";

const 候補を検索できないメッセージ = "ユーザーを検索できませんでした";

const userDetailRoute = createRoute({
  operationId: "fetchUserDetail",
  method: "get",
  path: "/detail",
  request: { query: userDetailQuerySchema },
  responses: {
    200: jsonContent(userDetailSchema, "ユーザー詳細"),
  },
});

const userDetailsRoute = createRoute({
  operationId: "fetchUserDetails",
  method: "get",
  path: "/details",
  request: { query: userDetailsQuerySchema },
  responses: {
    200: jsonContent(userDetailsSchema, "ユーザー詳細一覧"),
  },
});

const searchUsersRoute = createRoute({
  operationId: "searchUsers",
  method: "get",
  path: "/search",
  request: { query: searchUsersQuerySchema },
  responses: {
    200: jsonContent(mentionCandidatesSchema, "メンション候補の一覧"),
    503: jsonContent(
      messageSchema(候補を検索できないメッセージ),
      "ユーザー情報の取得元に接続できない",
    ),
  },
});

export const userApp = new OpenAPIHono()
  .openapi(userDetailRoute, async (c) => {
    const { userName } = c.req.valid("query");

    return runtime.runPromise(
      Effect.gen(function* () {
        const directory = yield* UserDirectory;
        return yield* directory.ユーザー名で取得する(userName);
      }).pipe(
        Effect.map((detail) => c.json(detail, 200)),
        Effect.tapError((error) => Effect.logError(error.message)),
        Effect.provideService(ClerkClientPort, c.get("clerk")),
      ),
    );
  })
  .openapi(userDetailsRoute, async (c) => {
    const { userIds } = c.req.valid("query");

    return runtime.runPromise(
      Effect.gen(function* () {
        const directory = yield* UserDirectory;
        return yield* directory.ユーザーID一覧で取得する(userIds);
      }).pipe(
        Effect.map((details) => c.json(details, 200)),
        Effect.tapError((error) => Effect.logError(error.message)),
        Effect.provideService(ClerkClientPort, c.get("clerk")),
      ),
    );
  })
  .openapi(searchUsersRoute, async (c) => {
    const { q } = c.req.valid("query");

    return runtime.runPromise(
      メンション候補を探す(q).pipe(
        Effect.map((candidates) =>
          c.json(
            candidates.map(
              ({ id, firstName, lastName, imageUrl, userName }) => ({
                id,
                firstName,
                lastName,
                imageUrl,
                userName,
              }),
            ),
            200,
          ),
        ),
        Effect.tapError((error) => Effect.logError(error.message)),
        Effect.catchTag("ClerkError", () =>
          Effect.succeed(
            c.json({ message: 候補を検索できないメッセージ }, 503),
          ),
        ),
        Effect.provideService(AuthContext, { userId: c.get("userId") }),
        Effect.provideService(ClerkClientPort, c.get("clerk")),
      ),
    );
  });
