import type { BetterAuthPlugin } from "better-auth";
import {
  APIError,
  createAuthEndpoint,
  createAuthMiddleware,
  isAPIError,
} from "better-auth/api";
import type { emailOTP } from "better-auth/plugins";
import { ログインの経路 } from "../sensitive-paths";
import { 入力のアドレスを読む } from "./request-address";

export const 登録の有無を応答に出さない = ({
  endpoints: {
    sendVerificationOTP: 元の発行の処理,
    signInEmailOTP: 元のログインの処理,
  },
  $ERROR_CODES: { OTP_EXPIRED, TOO_MANY_ATTEMPTS, INVALID_OTP },
}: Pick<ReturnType<typeof emailOTP>, "endpoints" | "$ERROR_CODES">) => {
  // 未登録のアドレスにはコードが残らず、期限切れと回数超過が起きない
  const 登録の有無が分かる理由: readonly unknown[] = [
    OTP_EXPIRED.code,
    TOO_MANY_ATTEMPTS.code,
  ];

  return {
    id: "uniform-sign-in",
    hooks: {
      before: [
        {
          matcher: ({ path }) => path === ログインの経路,
          handler: createAuthMiddleware(async (ctx) => ({
            context: {
              body: {
                email: 入力のアドレスを読む({ body: ctx.body, field: "email" }),
              },
            },
          })),
        },
      ],
    },
    endpoints: {
      // 発行の処理は、登録の有無で DB の呼び出しの回数が変わるので、応答の後に回す
      sendVerificationOTP: createAuthEndpoint(
        "/email-otp/send-verification-otp",
        元の発行の処理.options,
        async (ctx) => {
          await ctx.context.runInBackgroundOrAwait(
            元の発行の処理({
              ...ctx,
              context: {
                ...ctx.context,
                runInBackgroundOrAwait: async (送信: unknown) => {
                  await 送信;
                },
              },
              asResponse: false,
            }),
          );
          return ctx.json({ success: true });
        },
      ),
      // after hook では本文しか替わらず、状態コードに元の失敗の 403 が残る
      signInEmailOTP: createAuthEndpoint(
        ログインの経路,
        元のログインの処理.options,
        async (ctx) => {
          const { headers, response } = await 元のログインの処理({
            ...ctx,
            asResponse: false,
            returnHeaders: true,
          }).catch((error: unknown) => {
            throw isAPIError(error) &&
              登録の有無が分かる理由.includes(error.body?.code)
              ? APIError.from("BAD_REQUEST", INVALID_OTP)
              : error;
          });
          headers.forEach((value, key) => {
            ctx.responseHeaders.append(key, value);
          });
          return ctx.json(response);
        },
      ),
    },
  } satisfies BetterAuthPlugin;
};
