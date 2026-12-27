import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { Effect } from "effect";
import { AuthContext } from "#/domain/auth/principal";
import { ClerkClientPort } from "#/domain/clerk/client";
import { MentionSearchLimiter } from "#/domain/mention/search-limiter";
import { UserDirectory } from "#/domain/user/service";
import { メンション候補の検索回数を制限する } from "#/infrastructure/cloudflare/mention-search-limiter";
import { runtime } from "#/infrastructure/runtime";
import type { Bindings } from "#/lib/bindings";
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
const 検索が多すぎるメッセージ =
  "検索の回数が多すぎます。少し待ってから再試行してください";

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
    429: jsonContent(
      messageSchema(検索が多すぎるメッセージ),
      "1 分あたりの検索回数の上限に達した",
    ),
    503: jsonContent(
      messageSchema(候補を検索できないメッセージ),
      "ユーザー情報の取得元に接続できない",
    ),
  },
});

export const userApp = new OpenAPIHono<Bindings>()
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
        Effect.catchTag("TooManySearchesError", () =>
          Effect.succeed(c.json({ message: 検索が多すぎるメッセージ }, 429)),
        ),
        Effect.tapError((error) => Effect.logError(error.message)),
        Effect.catchTag("ClerkError", () =>
          Effect.succeed(
            c.json({ message: 候補を検索できないメッセージ }, 503),
          ),
        ),
        Effect.provideService(
          MentionSearchLimiter,
          メンション候補の検索回数を制限する(c.env.MENTION_SEARCH_LIMIT),
        ),
        Effect.provideService(AuthContext, { userId: c.get("userId") }),
        Effect.provideService(ClerkClientPort, c.get("clerk")),
      ),
    );
  });
