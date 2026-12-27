import type { BetterAuthPlugin, User } from "better-auth";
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
import {
  メールアドレスの一意制約,
  重複した制約の名前,
} from "#/infrastructure/postgres/unique-violation";
import { 秘密を伏せた記録 } from "../auth-log";
import { 入力のアドレスを読む } from "./request-address";
import { 接続元を決める } from "./request-source";

type 元の処理 = Pick<
  ReturnType<typeof emailOTP>["endpoints"],
  "requestEmailChangeEmailOTP" | "changeEmailEmailOTP"
>;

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
  元の処理: {
    requestEmailChangeEmailOTP: 元の要求の処理,
    changeEmailEmailOTP: 元の変更の処理,
  },
  旧アドレスに知らせる,
}: {
  元の処理: 元の処理;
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
      requestEmailChangeEmailOTP: createAuthEndpoint(
        要求の経路,
        元の要求の処理.options,
        async (ctx) => {
          const { headers, response } = await 元の要求の処理({
            ...ctx,
            // 既定の runInBackgroundOrAwait は、待つときも送信の失敗を握りつぶす
            context: {
              ...ctx.context,
              runInBackgroundOrAwait: async (送信: unknown) => {
                await 送信;
              },
            },
            asResponse: false,
            returnHeaders: true,
          });
          headers.forEach((value, key) => {
            ctx.responseHeaders.append(key, value);
          });
          return ctx.json(response);
        },
      ),
      changeEmailEmailOTP: createAuthEndpoint(
        変更の経路,
        {
          method: "POST",
          body: z.object({ newEmail: z.string(), otp: z.string() }),
          use: [sensitiveSessionMiddleware],
        },
        async (ctx) => {
          const { session, user } = ctx.context.session;
          const { adapter, internalAdapter } = ctx.context;

          const ほかのセッションを消す = () =>
            adapter.deleteMany({
              model: "session",
              where: [
                { field: "userId", value: user.id },
                { field: "token", operator: "ne", value: session.token },
              ],
            });

          // 元の処理が updateUser を呼ぶのは、コードの確認が通った後だけ
          const updateUser = async (
            userId: string,
            data: Partial<User> & Record<string, unknown>,
          ) => {
            await ほかのセッションを消す();
            const updated = await internalAdapter.updateUser(userId, data);
            if (!updated) {
              throw new Error("アドレスを変える利用者が見つからない");
            }
            // 1 回目に消してからアドレスを書くまでの間に、旧アドレスのコードで入れる
            await ほかのセッションを消す().catch((error: unknown) => {
              console.error(
                秘密を伏せた記録({
                  message: "アドレスを変えた後に、ほかのセッションを消せない",
                  details: [error],
                }),
              );
            });
            await ctx.context.runInBackgroundOrAwait(
              旧アドレスに知らせる({
                address: user.email,
                source: 接続元を決める({
                  headers: ctx.headers,
                  options: ctx.context.options,
                }),
              }),
            );
            return updated;
          };

          const { headers } = await 元の変更の処理({
            ...ctx,
            context: {
              ...ctx.context,
              internalAdapter: { ...internalAdapter, updateUser },
            },
            asResponse: false,
            returnHeaders: true,
          }).catch((error: unknown) => {
            throw 使われているという応答か(error) ||
              重複した制約の名前(error) === メールアドレスの一意制約
              ? 使われているという失敗()
              : error;
          });
          headers.forEach((value, key) => {
            ctx.responseHeaders.append(key, value);
          });
          return ctx.json({ success: true });
        },
      ),
    },
  }) satisfies BetterAuthPlugin;
