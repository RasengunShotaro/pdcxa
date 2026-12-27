import type { BetterAuthPlugin } from "better-auth";
import {
  APIError,
  createAuthEndpoint,
  createAuthMiddleware,
  getSessionFromCtx,
  isAPIError,
  sensitiveSessionMiddleware,
} from "better-auth/api";
import type { emailOTP } from "better-auth/plugins";
import { z } from "zod";
import { 重複した制約の名前 } from "#/infrastructure/postgres/unique-violation";
import { 入力のアドレスを読む } from "./request-address";
import { 接続元を決める } from "./request-source";

type 元の変更の処理 = ReturnType<
  typeof emailOTP
>["endpoints"]["changeEmailEmailOTP"];

const 要求の経路 = "/email-otp/request-email-change";
const 変更の経路 = "/email-otp/change-email";

const 使われているという失敗 = () =>
  new APIError("CONFLICT", {
    code: "EMAIL_TAKEN",
    message: "Email already in use",
  });

// 元の処理は、コードの確認の後で見つけた重複を、code の無い 400 で返す
const 使われているという応答か = (error: unknown): boolean =>
  isAPIError(error) && error.body?.message === "Email already in use";

export const メールアドレスの変更を守る = ({
  元の変更の処理,
  旧アドレスに知らせる,
}: {
  元の変更の処理: 元の変更の処理;
  旧アドレスに知らせる: (p: {
    address: string;
    source: string;
  }) => Promise<void>;
}) =>
  ({
    id: "email-change",
    hooks: {
      before: [
        {
          matcher: ({ path }) => path === 要求の経路 || path === 変更の経路,
          handler: createAuthMiddleware(async (ctx) => {
            const newEmail = 入力のアドレスを読む({
              body: ctx.body,
              field: "newEmail",
            });
            const [current, owner] = await Promise.all([
              getSessionFromCtx(ctx),
              ctx.context.internalAdapter.findUserByEmail(newEmail),
            ]);
            if (owner && owner.user.id === current?.user.id) {
              throw new APIError("BAD_REQUEST", {
                code: "EMAIL_IS_THE_SAME",
                message: "Email is the same",
              });
            }
            if (owner) {
              throw 使われているという失敗();
            }
            return { context: { body: { newEmail } } };
          }),
        },
      ],
    },
    endpoints: {
      changeEmailEmailOTP: createAuthEndpoint(
        変更の経路,
        {
          method: "POST",
          body: z.object({ newEmail: z.string(), otp: z.string() }),
          use: [sensitiveSessionMiddleware],
        },
        async (ctx) => {
          const { session, user } = ctx.context.session;

          const { headers } = await 元の変更の処理({
            ...ctx,
            asResponse: false,
            returnHeaders: true,
          }).catch((error: unknown) => {
            throw 使われているという応答か(error) ||
              重複した制約の名前(error) === "users_email_unique"
              ? 使われているという失敗()
              : error;
          });
          headers.forEach((value, key) => {
            ctx.responseHeaders.append(key, value);
          });

          try {
            await ctx.context.adapter.deleteMany({
              model: "session",
              where: [
                { field: "userId", value: user.id },
                { field: "token", operator: "ne", value: session.token },
              ],
            });
          } finally {
            await ctx.context.runInBackgroundOrAwait(
              旧アドレスに知らせる({
                address: user.email,
                source: 接続元を決める({
                  headers: ctx.headers,
                  options: ctx.context.options,
                }),
              }),
            );
          }
          return ctx.json({ success: true });
        },
      ),
    },
  }) satisfies BetterAuthPlugin;
