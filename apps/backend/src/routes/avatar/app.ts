import { OpenAPIHono } from "@hono/zod-openapi";
import { Effect } from "effect";
import { R2Storage } from "#/domain/storage/r2";
import { runtime } from "#/infrastructure/runtime";
import type { Bindings } from "#/lib/bindings";
import { アイコンを取得する } from "#/services/user/fetch-avatar";

export const avatarApp = new OpenAPIHono<Bindings>().get("/:key", async (c) => {
  const image = await runtime.runPromise(
    アイコンを取得する(c.req.param("key")).pipe(
      Effect.tapError((error) => Effect.logError(error.message)),
      Effect.provideService(R2Storage, c.env.R2),
    ),
  );

  if (!image) {
    return c.json({ message: "画像が見つかりません" }, 404);
  }

  return c.body(image.body, 200, {
    "Content-Type": image.contentType,
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  });
});
