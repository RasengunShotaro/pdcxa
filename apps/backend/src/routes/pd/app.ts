import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { Effect } from "effect";
import { HTTPException } from "hono/http-exception";
import { AuthContext } from "#/domain/auth/principal";
import { ClerkClientPort } from "#/domain/clerk/client";
import { R2Storage } from "#/domain/storage/r2";
import { runtime } from "#/infrastructure/runtime";
import type { Bindings } from "#/lib/bindings";
import { GIFを含むPDを作成する } from "#/services/pd/create-gif-pd";
import { PDを作成する } from "#/services/pd/create-pd";
import { ブックマークしたPD一覧を取得する } from "#/services/pd/fetch-bookmarked-pds";
import { あしあとを取得する } from "#/services/pd/fetch-footprint";
import { PD画像を取得する } from "#/services/pd/fetch-pd-image";
import { PD一覧を取得する } from "#/services/pd/fetch-pds";
import { PD週間統計を取得する } from "#/services/pd/fetch-weekly-stats";
import { PDのブックマーク状態を更新する } from "#/services/pd/update-pd-bookmark";
import { PDのいいね状態を更新する } from "#/services/pd/update-pd-like";
import {
  jsonContent,
  messageSchema,
  メンションの宛先を確認できないメッセージ,
} from "../common/openapi";
import { PDをレスポンス形式にする } from "./response";
import {
  createGifPdFormSchema,
  createPdFormSchema,
  fetchBookmarkedPdQuerySchema,
  fetchPdImageParamSchema,
  fetchPdQuerySchema,
  footprintSchema,
  mutatePdBookmarkSchema,
  mutatePdLikeSchema,
  pdDetailSchema,
  pdImageBinarySchema,
  pdItemSchema,
  weeklyStatsSchema,
} from "./schema";

const 引用元が見つからないメッセージ = "引用元のPDが見つかりません";

const fetchPdRoute = createRoute({
  operationId: "fetchPds",
  method: "get",
  path: "/",
  request: { query: fetchPdQuerySchema },
  responses: {
    200: jsonContent(pdDetailSchema, "PD一覧"),
  },
});

const fetchWeeklyStatsRoute = createRoute({
  operationId: "fetchWeeklyStats",
  method: "get",
  path: "/stats/weekly",
  responses: {
    200: jsonContent(weeklyStatsSchema, "PD週間統計"),
  },
});

const fetchFootprintRoute = createRoute({
  operationId: "fetchFootprint",
  method: "get",
  path: "/stats/footprint",
  responses: {
    200: jsonContent(footprintSchema, "本人の日ごとの活動（あしあと）"),
  },
});

const createPdRoute = createRoute({
  operationId: "createPd",
  method: "post",
  path: "/create",
  request: {
    body: {
      content: { "multipart/form-data": { schema: createPdFormSchema } },
    },
  },
  responses: {
    201: jsonContent(pdItemSchema, "作成成功"),
    404: jsonContent(
      messageSchema(引用元が見つからないメッセージ),
      "引用元のPDが存在しない",
    ),
    503: jsonContent(
      messageSchema(メンションの宛先を確認できないメッセージ),
      "メンションの宛先を確認できない",
    ),
  },
});

const createGifPdRoute = createRoute({
  operationId: "createGifPd",
  method: "post",
  path: "/create-gif",
  request: {
    body: {
      content: { "multipart/form-data": { schema: createGifPdFormSchema } },
    },
  },
  responses: {
    201: jsonContent(pdItemSchema, "作成成功"),
    404: jsonContent(
      messageSchema(引用元が見つからないメッセージ),
      "引用元のPDが存在しない",
    ),
    503: jsonContent(
      messageSchema(メンションの宛先を確認できないメッセージ),
      "メンションの宛先を確認できない",
    ),
  },
});

const mutatePdLikeRoute = createRoute({
  operationId: "mutatePdLike",
  method: "put",
  path: "/like",
  request: {
    body: {
      content: { "application/json": { schema: mutatePdLikeSchema } },
    },
  },
  responses: {
    201: jsonContent(messageSchema("いいね状態を更新しました"), "更新成功"),
  },
});

const mutatePdBookmarkRoute = createRoute({
  operationId: "mutatePdBookmark",
  method: "put",
  path: "/bookmark",
  request: {
    body: {
      content: { "application/json": { schema: mutatePdBookmarkSchema } },
    },
  },
  responses: {
    200: jsonContent(
      messageSchema("ブックマーク状態を更新しました"),
      "更新成功",
    ),
  },
});

const fetchBookmarkedPdsRoute = createRoute({
  operationId: "fetchBookmarkedPds",
  method: "get",
  path: "/bookmarks",
  request: { query: fetchBookmarkedPdQuerySchema },
  responses: {
    200: jsonContent(pdDetailSchema, "ブックマークしたPD一覧"),
  },
});

const fetchPdImageRoute = createRoute({
  operationId: "fetchPdImage",
  method: "get",
  path: "/image/{fileName}",
  request: { params: fetchPdImageParamSchema },
  responses: {
    200: {
      description: "PD画像のバイナリ",
      content: {
        "application/octet-stream": { schema: pdImageBinarySchema },
      },
    },
  },
});

export const pdApp = new OpenAPIHono<Bindings>()
  .openapi(fetchPdRoute, async (c) => {
    const { pdId, userName, cursor } = c.req.valid("query");

    return runtime.runPromise(
      PD一覧を取得する({ pdId, userName, cursor }).pipe(
        Effect.map((result) =>
          c.json(
            {
              items: result.items.map(PDをレスポンス形式にする),
              nextCursor: result.nextCursor,
            },
            200,
          ),
        ),
        Effect.tapError((error) => Effect.logError(error.message)),
        Effect.provideService(AuthContext, { userId: c.get("userId") }),
        Effect.provideService(ClerkClientPort, c.get("clerk")),
      ),
    );
  })
  .openapi(fetchWeeklyStatsRoute, async (c) =>
    runtime.runPromise(
      PD週間統計を取得する().pipe(
        Effect.map((統計) => c.json(統計, 200)),
        Effect.tapError((error) => Effect.logError(error.message)),
      ),
    ),
  )
  .openapi(fetchFootprintRoute, async (c) =>
    runtime.runPromise(
      あしあとを取得する().pipe(
        Effect.map((あしあと) => c.json(あしあと, 200)),
        Effect.tapError((error) => Effect.logError(error.message)),
        Effect.provideService(AuthContext, { userId: c.get("userId") }),
      ),
    ),
  )
  .openapi(createPdRoute, async (c) => {
    const { content, image, quotedPdId } = c.req.valid("form");

    return runtime.runPromise(
      PDを作成する({ content, image, quotedPdId }).pipe(
        Effect.map((created) => c.json(PDをレスポンス形式にする(created), 201)),
        Effect.catchTag("QuotedPdNotFoundError", () =>
          Effect.succeed(
            c.json({ message: 引用元が見つからないメッセージ }, 404),
          ),
        ),
        Effect.catchTag("ClerkError", (error) =>
          Effect.logError(error.message).pipe(
            Effect.as(
              c.json(
                { message: メンションの宛先を確認できないメッセージ },
                503,
              ),
            ),
          ),
        ),
        Effect.tapError((error) => Effect.logError(error.message)),
        Effect.provideService(AuthContext, { userId: c.get("userId") }),
        Effect.provideService(ClerkClientPort, c.get("clerk")),
        Effect.provideService(R2Storage, c.env.R2),
      ),
    );
  })
  .openapi(createGifPdRoute, async (c) => {
    const { content, image, quotedPdId } = c.req.valid("form");

    return runtime.runPromise(
      GIFを含むPDを作成する({ content, image, quotedPdId }).pipe(
        Effect.map((created) => c.json(PDをレスポンス形式にする(created), 201)),
        Effect.catchTag("QuotedPdNotFoundError", () =>
          Effect.succeed(
            c.json({ message: 引用元が見つからないメッセージ }, 404),
          ),
        ),
        Effect.catchTag("ClerkError", (error) =>
          Effect.logError(error.message).pipe(
            Effect.as(
              c.json(
                { message: メンションの宛先を確認できないメッセージ },
                503,
              ),
            ),
          ),
        ),
        Effect.tapError((error) => Effect.logError(error.message)),
        Effect.provideService(AuthContext, { userId: c.get("userId") }),
        Effect.provideService(ClerkClientPort, c.get("clerk")),
        Effect.provideService(R2Storage, c.env.R2),
      ),
    );
  })
  .openapi(mutatePdLikeRoute, async (c) => {
    const { pdId } = c.req.valid("json");

    return runtime.runPromise(
      PDのいいね状態を更新する({ pdId }).pipe(
        Effect.map(() => c.json({ message: "いいね状態を更新しました" }, 201)),
        Effect.tapError((error) => Effect.logError(error.message)),
        Effect.provideService(AuthContext, { userId: c.get("userId") }),
      ),
    );
  })
  .openapi(mutatePdBookmarkRoute, async (c) => {
    const { pdId, bookmarked } = c.req.valid("json");

    return runtime.runPromise(
      PDのブックマーク状態を更新する({ pdId, bookmarked }).pipe(
        Effect.map(() =>
          c.json({ message: "ブックマーク状態を更新しました" }, 200),
        ),
        Effect.tapError((error) => Effect.logError(error.message)),
        Effect.provideService(AuthContext, { userId: c.get("userId") }),
      ),
    );
  })
  .openapi(fetchBookmarkedPdsRoute, async (c) => {
    const { cursor } = c.req.valid("query");

    return runtime.runPromise(
      ブックマークしたPD一覧を取得する({ cursor }).pipe(
        Effect.map((result) =>
          c.json(
            {
              items: result.items.map(PDをレスポンス形式にする),
              nextCursor: result.nextCursor,
            },
            200,
          ),
        ),
        Effect.tapError((error) => Effect.logError(error.message)),
        Effect.provideService(AuthContext, { userId: c.get("userId") }),
      ),
    );
  })
  .openapi(fetchPdImageRoute, async (c) => {
    const { fileName } = c.req.valid("param");

    const image = await runtime.runPromise(
      PD画像を取得する({ fileName }).pipe(
        Effect.tapError((error) => Effect.logError(error.message)),
        Effect.provideService(R2Storage, c.env.R2),
      ),
    );

    if (!image) {
      throw new HTTPException(404, { message: "画像が見つかりません" });
    }

    return c.body(image.body, 200, {
      "Content-Type": image.contentType,
      "Cache-Control": "private, max-age=31536000, immutable",
    });
  });
