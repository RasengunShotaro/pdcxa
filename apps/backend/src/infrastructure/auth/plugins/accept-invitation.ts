import type { BetterAuthPlugin } from "better-auth";
import {
  APIError,
  createAuthEndpoint,
  formCsrfMiddleware,
} from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { Result } from "effect";
import { z } from "zod";
import {
  type Invitation,
  使える招待か,
  使用済みの招待か,
} from "#/domain/invitation/invitation";
import { プロフィールを検査する } from "#/domain/user/profile";
import {
  メールアドレスの一意制約,
  ユーザー名の一意制約,
  重複した制約の名前,
} from "#/infrastructure/postgres/unique-violation";
import { 秘密を伏せた記録 } from "../auth-log";
import type { 認証の依存 } from "../create-auth";

const 文字の欄 = z.string().catch("");

const 確認の入力 = z.object({ token: 文字の欄 }).catch({ token: "" });

const 登録の入力 = z
  .object({ token: 文字の欄, displayName: 文字の欄, userName: 文字の欄 })
  .catch({ token: "", displayName: "", userName: "" });

const 使えない招待という失敗 = () =>
  new APIError("BAD_REQUEST", {
    code: "INVITATION_INVALID",
    message: "Invalid invitation",
  });

const プロフィールの誤りという失敗 = () =>
  new APIError("BAD_REQUEST", {
    code: "INVALID_PROFILE",
    message: "Invalid profile",
  });

const 登録済みという失敗 = () =>
  new APIError("CONFLICT", {
    code: "ALREADY_REGISTERED",
    message: "Already registered",
  });

const ユーザー名が使用済みという失敗 = () =>
  new APIError("CONFLICT", {
    code: "USER_NAME_TAKEN",
    message: "User name already in use",
  });

const 使える招待に絞る = (invitation: Invitation | null): Invitation => {
  if (!invitation || !使える招待か({ invitation, now: new Date() })) {
    throw 使えない招待という失敗();
  }
  return invitation;
};

const 登録の失敗を見分ける = async ({
  error,
  アドレスは登録済みか,
}: {
  error: unknown;
  アドレスは登録済みか: () => Promise<boolean>;
}): Promise<unknown> => {
  const 制約 = 重複した制約の名前(error);
  if (制約 === メールアドレスの一意制約) {
    return 登録済みという失敗();
  }
  if (制約 === ユーザー名の一意制約) {
    // 両方が重なったとき、どちらの制約で失敗するかは、DB が索引を作った順で変わる
    return (await アドレスは登録済みか())
      ? 登録済みという失敗()
      : ユーザー名が使用済みという失敗();
  }
  return error;
};

export const 招待で登録する = ({
  招待を探す,
  招待を使用済みにする,
}: Pick<認証の依存, "招待を探す" | "招待を使用済みにする">) =>
  ({
    id: "accept-invitation",
    endpoints: {
      checkInvitation: createAuthEndpoint(
        "/invitation/check",
        { method: "POST", body: 確認の入力 },
        async (ctx) => {
          const { email } = 使える招待に絞る(await 招待を探す(ctx.body.token));
          return ctx.json({ email });
        },
      ),
      acceptInvitation: createAuthEndpoint(
        "/invitation/accept",
        // 全体にかかる Origin の確認は、cookie の無い要求を素通しする
        { method: "POST", body: 登録の入力, use: [formCsrfMiddleware] },
        async (ctx) => {
          const { internalAdapter } = ctx.context;
          const { token, displayName, userName } = ctx.body;

          const found = await 招待を探す(token);
          if (found && 使用済みの招待か(found)) {
            throw 登録済みという失敗();
          }
          const { id, email } = 使える招待に絞る(found);

          const profile = プロフィールを検査する({ displayName, userName });
          if (Result.isFailure(profile)) {
            throw プロフィールの誤りという失敗();
          }

          const user = await internalAdapter
            .createUser(
              {
                email,
                emailVerified: true,
                name: profile.success.displayName,
                userName: profile.success.userName,
              },
              { method: "invitation" },
            )
            .catch(async (error: unknown) => {
              throw await 登録の失敗を見分ける({
                error,
                アドレスは登録済みか: async () =>
                  (await internalAdapter.findUserByEmail(email)) !== null,
              });
            });

          await 招待を使用済みにする({ id, email }).catch((error: unknown) => {
            console.error(
              秘密を伏せた記録({
                message: "登録に使われた招待を使用済みにできない",
                details: [error],
              }),
            );
          });

          const session = await internalAdapter
            .createSession(user.id)
            .catch((error: unknown) => {
              throw new Error("登録した人のセッションを発行できない", {
                cause: error,
              });
            });
          await setSessionCookie(ctx, { session, user });
          return ctx.json({ success: true });
        },
      ),
    },
  }) satisfies BetterAuthPlugin;
