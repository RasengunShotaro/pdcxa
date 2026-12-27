import type { MiddlewareHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import { 環境変数を読む } from "./env";

const 読むだけのmethod: readonly string[] = ["GET", "HEAD"];

export const 同一オリジンMiddleware: MiddlewareHandler = async (c, next) => {
  if (
    !読むだけのmethod.includes(c.req.method) &&
    c.req.header("origin") !== new URL(環境変数を読む("APP_URL")).origin
  ) {
    throw new HTTPException(403, {
      message: "この画面からの操作ではないため、受け付けられません",
    });
  }
  await next();
};
