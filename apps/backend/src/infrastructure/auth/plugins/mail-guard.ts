import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import type { 認証の依存 } from "../create-auth";
import { 入力のアドレスを読む } from "./request-address";
import { 接続元を決める } from "./request-source";

type 要求の種類 = Parameters<認証の依存["要求を受け付ける"]>[0]["kind"];

export const 送りすぎを止める = ({
  要求を受け付ける,
}: Pick<認証の依存, "要求を受け付ける">) => {
  const 受け付けるか断る = async (
    request: Parameters<認証の依存["要求を受け付ける"]>[0],
  ): Promise<void> => {
    if ((await 要求を受け付ける(request)) === "too-many") {
      throw new APIError("TOO_MANY_REQUESTS", {
        code: "TOO_MANY_MAIL_REQUESTS",
        message: "Too many mail requests",
      });
    }
  };

  const 送信の前に数える = ({
    path: 対象,
    field,
    kind,
  }: {
    path: string;
    field: "email" | "newEmail";
    kind: 要求の種類;
  }) => ({
    matcher: ({ path }: { path?: string }) => path === 対象,
    handler: createAuthMiddleware(async (ctx) => {
      if (kind === "sign-in" && ctx.body?.type !== "sign-in") {
        throw new APIError("BAD_REQUEST", {
          code: "INVALID_OTP_TYPE",
          message: "Invalid OTP type",
        });
      }
      const address = 入力のアドレスを読む({ body: ctx.body, field });
      await 受け付けるか断る({
        address,
        source: 接続元を決める({
          headers: ctx.headers,
          options: ctx.context.options,
        }),
        kind,
      });
      return { context: { body: { [field]: address } } };
    }),
  });

  return {
    id: "mail-guard",
    hooks: {
      before: [
        送信の前に数える({
          path: "/email-otp/send-verification-otp",
          field: "email",
          kind: "sign-in",
        }),
        送信の前に数える({
          path: "/email-otp/request-email-change",
          field: "newEmail",
          kind: "change-email",
        }),
      ],
    },
  } satisfies BetterAuthPlugin;
};
