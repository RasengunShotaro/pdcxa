import type { MiddlewareHandler } from "hono";
import { ログイン中の人を確かめる } from "./auth";
import { 応答の後の預け先 } from "./execution-context";

declare module "hono" {
  interface ContextVariableMap {
    userId: string;
  }
}

export const ログイン状態Middleware: MiddlewareHandler = async (c, next) => {
  const { userId, cookies } = await ログイン中の人を確かめる({
    headers: c.req.raw.headers,
    応答の後に行う: 応答の後の預け先(c),
  });

  if (userId === null) {
    c.res = c.text("ログインしていません", 401);
  } else {
    c.set("userId", userId);
    await next();
  }

  for (const cookie of cookies) {
    c.header("set-cookie", cookie, { append: true });
  }
};
