import { BASE_ERROR_CODES, type BetterAuthPlugin } from "better-auth";
import {
  APIError,
  createAuthMiddleware,
  getAuthoritativeSessionFromCtx,
} from "better-auth/api";
import { 再確認が要る経路 } from "../sensitive-paths";

export const 再確認を求める = () =>
  ({
    id: "fresh-session",
    hooks: {
      before: [
        {
          matcher: ({ path }) =>
            path !== undefined && 再確認が要る経路.includes(path),
          handler: createAuthMiddleware(async (ctx) => {
            const current = await getAuthoritativeSessionFromCtx(ctx);
            if (!current) {
              throw new APIError("UNAUTHORIZED", {
                code: "UNAUTHORIZED",
                message: "Unauthorized",
              });
            }
            const 経過 = Date.now() - current.session.createdAt.getTime();
            if (!(経過 < ctx.context.sessionConfig.freshAge * 1000)) {
              throw APIError.from(
                "FORBIDDEN",
                BASE_ERROR_CODES.SESSION_NOT_FRESH,
              );
            }
          }),
        },
      ],
    },
  }) satisfies BetterAuthPlugin;
