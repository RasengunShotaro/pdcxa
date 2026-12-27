import type { MiddlewareHandler } from "hono";
import { APIの要求の接続元 } from "#/infrastructure/auth/plugins/request-source";
import { 回数の内か } from "#/infrastructure/cloudflare/rate-limit";
import { runtime } from "#/infrastructure/runtime";
import type { Bindings } from "./bindings";

export const メールを送りうる経路 = [
  "/api/auth/email-otp/send-verification-otp",
  "/api/auth/email-otp/request-email-change",
  "/api/support/request",
  "/api/invitation/create",
];

export const メールの要求の回数を制限するMiddleware: MiddlewareHandler<
  Bindings
> = async (c, next) => {
  const 受け付ける = await runtime.runPromise(
    回数の内か(() =>
      c.env.AUTH_MAIL_LIMIT.limit({
        key: APIの要求の接続元(c.req.raw.headers),
      }),
    ),
  );
  if (!受け付ける) {
    return c.json(
      {
        code: "TOO_MANY_MAIL_REQUESTS",
        message: "短い時間に要求が続いたため、受け付けられません",
      },
      429,
    );
  }
  await next();
};
