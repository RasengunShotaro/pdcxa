import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { APIError, isAPIError } from "better-auth/api";
import { emailOTP } from "better-auth/plugins";
import { uuidv7 } from "uuidv7";
import {
  accounts,
  passkeys,
  sessions,
  users,
  verifications,
} from "#/db/schema";
import type { Invitation } from "#/domain/invitation/invitation";
import type { メール, 送信の要求の種類 } from "#/domain/mail/sender";
import type { DbClient } from "#/lib/db";
import { 秘密を伏せた記録 } from "./auth-log";
import { 招待で登録する } from "./plugins/accept-invitation";
import { 使う経路だけを通す } from "./plugins/closed-paths";
import { メールアドレスの変更を守る } from "./plugins/email-change";
import { 再確認を求める } from "./plugins/fresh-session";
import { セッションのトークンを応答に出さない } from "./plugins/hidden-token";
import { 送りすぎを止める } from "./plugins/mail-guard";
import { ログアウトの失敗を伝える } from "./plugins/sign-out";
import { 登録の有無を応答に出さない } from "./plugins/uniform-sign-in";
import { ログインの経路, 使わない経路, 認証の入口 } from "./sensitive-paths";
import { セッションの失敗を見張る } from "./session-failure";

export type 認証の依存 = {
  readonly db: DbClient;
  readonly appUrl: string;
  readonly secret: string;
  readonly メールを送る: (mail: メール) => Promise<void>;
  readonly 要求を受け付ける: (request: {
    readonly address: string;
    readonly source: string;
    readonly kind: 送信の要求の種類;
  }) => Promise<"ok" | "too-many">;
  readonly 招待を探す: (token: string) => Promise<Invitation | null>;
  readonly 招待を使用済みにする: (
    invitation: Pick<Invitation, "id" | "email">,
  ) => Promise<void>;
  readonly 待つ: (ミリ秒: number) => Promise<void>;
  readonly 応答の後に行う?: (処理: Promise<unknown>) => void;
};

export type ログインの状態 = {
  readonly userId: string | null;
  readonly cookies: readonly string[];
};

const ログインの失敗を返すまでの最低時間 = 1000;

const メールの失敗を記録する = ({
  mail,
  error,
}: {
  mail: メール;
  error: unknown;
}): void => {
  const 記録 = 秘密を伏せた記録({
    message: `メールを送れない: ${mail.kind}`,
    details: [error],
  }).replaceAll(mail.to, "[伏せた値]");
  console.error(
    "code" in mail ? 記録.replaceAll(mail.code, "[伏せた値]") : 記録,
  );
};

export const 認証を作る = ({
  db,
  appUrl,
  secret,
  メールを送る,
  要求を受け付ける,
  招待を探す,
  招待を使用済みにする,
  待つ,
  応答の後に行う,
}: 認証の依存) => {
  const { origin, hostname } = new URL(appUrl);
  const { 見張る, 失敗を未ログインにしない } = セッションの失敗を見張る();

  const 失敗を応答に出さずに送る = async (mail: メール): Promise<void> => {
    try {
      await メールを送る(mail);
    } catch (error) {
      メールの失敗を記録する({ mail, error });
    }
  };

  const 失敗を応答で伝えて送る = async (mail: メール): Promise<void> => {
    try {
      await メールを送る(mail);
    } catch (error) {
      メールの失敗を記録する({ mail, error });
      throw new APIError("BAD_GATEWAY", {
        code: "MAIL_SEND_FAILED",
        message: "Failed to send mail",
      });
    }
  };

  const 旧アドレスに知らせる = async ({
    address,
    source,
  }: {
    address: string;
    source: string;
  }): Promise<void> => {
    const mail: メール = { kind: "email-changed", to: address };
    try {
      await 要求を受け付ける({ address, source, kind: mail.kind });
    } catch (error) {
      メールの失敗を記録する({ mail, error });
    }
    await 失敗を応答に出さずに送る(mail);
  };

  const メールのコード = emailOTP({
    otpLength: 6,
    expiresIn: 300,
    allowedAttempts: 3,
    disableSignUp: true,
    storeOTP: "hashed",
    changeEmail: { enabled: true },
    sendVerificationOTP: async ({ email, otp, type }) => {
      if (type === "sign-in") {
        await 失敗を応答に出さずに送る({ kind: type, to: email, code: otp });
      }
      if (type === "change-email") {
        await 失敗を応答で伝えて送る({ kind: type, to: email, code: otp });
      }
    },
  });

  const auth = betterAuth({
    appName: "PDCXA",
    baseURL: origin,
    basePath: 認証の入口,
    secret,
    trustedOrigins: [origin],
    disabledPaths: [...使わない経路],
    telemetry: { enabled: false },
    rateLimit: { enabled: false },
    database: 見張る(
      drizzleAdapter(db, {
        provider: "pg",
        transaction: false,
        schema: {
          user: users,
          session: sessions,
          account: accounts,
          verification: verifications,
          passkey: passkeys,
        },
      }),
    ),
    user: {
      additionalFields: {
        userName: { type: "string", required: false, input: false },
        badges: { type: "string[]", required: false, input: false },
      },
    },
    session: {
      expiresIn: 7776000,
      updateAge: 86400,
      freshAge: 600,
      cookieCache: { enabled: true, maxAge: 300 },
    },
    advanced: {
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
      database: { generateId: () => uuidv7() },
      // 書かないと、NODE_ENV が test のときだけ確認が外れ、テストが本番と違う動きになる
      disableOriginCheck: false,
      disableCSRFCheck: false,
      ...(応答の後に行う && { backgroundTasks: { handler: 応答の後に行う } }),
    },
    logger: {
      level: "warn",
      log: (level, message, ...details) => {
        console[level](秘密を伏せた記録({ message, details }));
      },
    },
    // 投げさせないと、ルーターが失敗をそのまま console.error に出し、SQL に渡した値が残る
    onAPIError: { throw: true },
    plugins: [
      使う経路だけを通す(),
      再確認を求める(),
      ログアウトの失敗を伝える(),
      メールのコード,
      メールアドレスの変更を守る({
        元の処理: メールのコード.endpoints,
        旧アドレスに知らせる,
      }),
      送りすぎを止める({ 要求を受け付ける }),
      登録の有無を応答に出さない(メールのコード),
      招待で登録する({ 招待を探す, 招待を使用済みにする }),
      passkey({
        rpID: hostname,
        rpName: "PDCXA",
        origin,
        authenticatorSelection: {
          userVerification: "required",
          residentKey: "required",
        },
      }),
      セッションのトークンを応答に出さない(),
    ],
  });

  const 応答を作る = async (request: Request): Promise<Response> => {
    try {
      return await 失敗を未ログインにしない(() => auth.handler(request));
    } catch (error) {
      console.error(
        秘密を伏せた記録({ message: "認証の処理に失敗した", details: [error] }),
      );
      return new Response(null, { status: 500 });
    }
  };

  const handler = async (request: Request): Promise<Response> => {
    const ログインの要求か =
      new URL(request.url).pathname === `${認証の入口}${ログインの経路}`;
    const 最低時間 = ログインの要求か
      ? 待つ(ログインの失敗を返すまでの最低時間)
      : Promise.resolve();
    const response = await 応答を作る(request);
    if (!response.ok) {
      await 最低時間;
    }
    return response;
  };

  const ログイン中の人を確かめる = async (
    headers: Headers,
  ): Promise<ログインの状態> => {
    try {
      const { response, headers: 配るheaders } = await auth.api.getSession({
        headers,
        returnHeaders: true,
      });
      return {
        userId: response?.user.id ?? null,
        cookies: 配るheaders.getSetCookie(),
      };
    } catch (error) {
      // 期限を延ばす間にログアウトされると、null でなく 401 を投げる
      if (isAPIError(error) && error.status === "UNAUTHORIZED") {
        return { userId: null, cookies: [] };
      }
      throw error;
    }
  };

  return { ...auth, handler, fetch: handler, ログイン中の人を確かめる };
};

export type Auth = ReturnType<typeof 認証を作る>;
