import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware, isAPIError } from "better-auth/api";
import { z } from "zod";
import { パスキーでのログインの経路, ログインの経路 } from "../sensitive-paths";

const ログインの応答 = z.object({ user: z.looseObject({ id: z.string() }) });

export const セッションのトークンを応答に出さない = () =>
  ({
    id: "hidden-token",
    hooks: {
      after: [
        {
          matcher: ({ path }) =>
            path === ログインの経路 || path === パスキーでのログインの経路,
          handler: createAuthMiddleware(async (ctx) => {
            const { returned } = ctx.context;
            return isAPIError(returned)
              ? undefined
              : ctx.json(ログインの応答.parse(returned));
          }),
        },
      ],
    },
  }) satisfies BetterAuthPlugin;
