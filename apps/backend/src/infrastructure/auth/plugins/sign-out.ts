import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { ログアウトの経路 } from "../sensitive-paths";

export const ログアウトの失敗を伝える = () =>
  ({
    id: "sign-out-failure",
    hooks: {
      before: [
        {
          matcher: ({ path }) => path === ログアウトの経路,
          // 元の処理は、削除の失敗を握りつぶして cookie を消す。先に消し、失敗ならここで止める
          handler: createAuthMiddleware(async (ctx) => {
            const token = await ctx.getSignedCookie(
              ctx.context.authCookies.sessionToken.name,
              ctx.context.secret,
            );
            if (token) {
              await ctx.context.internalAdapter.deleteSession(token);
            }
          }),
        },
      ],
    },
  }) satisfies BetterAuthPlugin;
