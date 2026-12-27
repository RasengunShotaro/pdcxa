import type { MiddlewareHandler } from "hono";

export const キャッシュ無効化Middleware: MiddlewareHandler = async (
  c,
  next,
) => {
  await next();
  const { headers } = c.res;
  if (headers.has("Set-Cookie") || !headers.has("Cache-Control")) {
    c.res.headers.set("Cache-Control", "no-store");
  }
};
