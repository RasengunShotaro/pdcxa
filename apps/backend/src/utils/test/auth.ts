import { Effect, Layer } from "effect";
import { MailLedger } from "#/domain/mail/ledger";
import { MailSender, type メール } from "#/domain/mail/sender";
import {
  type Auth,
  type 認証の依存,
  認証を作る,
} from "#/infrastructure/auth/create-auth";
import { DbClient } from "#/infrastructure/postgres/client";
import { InvitationRepositoryLive } from "#/infrastructure/postgres/invitation-repo";
import { メール台帳を作る } from "#/infrastructure/postgres/mail-ledger";
import { 認証の招待をつなぐ } from "#/lib/auth-invitation";
import { 認証のメールをつなぐ } from "#/lib/auth-mail";
import type { DbClient as DrizzleDb } from "#/lib/db";

export const テスト用の画面のURL = "https://app.example.com";
const テスト用の秘密 = "test-only-secret-0123456789-abcdefghijklmnop";

export const テスト用の認証の依存 = (
  db: DrizzleDb,
): { 依存: 認証の依存; 送られたメール: メール[] } => {
  const 送られたメール: メール[] = [];
  const layer = Layer.mergeAll(
    Layer.succeed(MailSender, {
      送る: (mail) => {
        送られたメール.push(mail);
        return Effect.void;
      },
    }),
    Layer.succeed(MailLedger, メール台帳を作る({ db, secret: テスト用の秘密 })),
    InvitationRepositoryLive.pipe(Layer.provide(Layer.succeed(DbClient, db))),
  );
  return {
    依存: {
      db,
      appUrl: テスト用の画面のURL,
      secret: テスト用の秘密,
      待つ: () => Promise.resolve(),
      ...認証のメールをつなぐ((effect) =>
        Effect.runPromise(effect.pipe(Effect.provide(layer))),
      ),
      ...認証の招待をつなぐ((effect) =>
        Effect.runPromise(effect.pipe(Effect.provide(layer))),
      ),
    },
    送られたメール,
  };
};

export const 認証のリクエスト = ({
  path,
  method = "POST",
  body,
  headers,
}: {
  path: string;
  method?: string;
  body?: unknown;
  headers?: HeadersInit;
}): Request => {
  const merged = new Headers({ origin: テスト用の画面のURL });
  new Headers(headers).forEach((value, key) => {
    merged.set(key, value);
  });
  if (body !== undefined) {
    merged.set("content-type", "application/json");
  }
  return new Request(`${テスト用の画面のURL}/api/auth${path}`, {
    method,
    headers: merged,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
};

export const 届いたコード = ({
  送られたメール,
  to,
}: {
  送られたメール: readonly メール[];
  to: string;
}): string => {
  const mail = 送られたメール.findLast((sent) => sent.to === to);
  if (!mail || !("code" in mail)) {
    throw new Error("コードのメールが届いていない");
  }
  return mail.code;
};

export const 発行されたcookie = (response: Response): string => {
  const 後勝ちのcookie = new Map(
    response.headers
      .getSetCookie()
      .map((cookie) => [cookie.split("=")[0], cookie]),
  );
  return [...後勝ちのcookie.values()]
    .filter((cookie) => !/;\s*max-age=0(;|$)/i.test(cookie))
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
};

export const テスト用の認証 = (
  db: DrizzleDb,
): {
  auth: Auth;
  送られたメール: メール[];
  ログインする: (email: string) => Promise<Headers>;
} => {
  const { 依存, 送られたメール } = テスト用の認証の依存(db);
  const auth = 認証を作る(依存);
  const 接続元の番号 = { 次: 1 };

  const ログインする = async (email: string): Promise<Headers> => {
    const headers = { "cf-connecting-ip": `198.51.100.${接続元の番号.次}` };
    接続元の番号.次 += 1;
    await auth.handler(
      認証のリクエスト({
        path: "/email-otp/send-verification-otp",
        body: { email, type: "sign-in" },
        headers,
      }),
    );
    const otp = 届いたコード({ 送られたメール, to: email });
    const response = await auth.handler(
      認証のリクエスト({
        path: "/sign-in/email-otp",
        body: { email, otp },
        headers,
      }),
    );
    if (!response.ok) {
      throw new Error(`ログインできない: ${response.status}`);
    }
    return new Headers({
      cookie: 発行されたcookie(response),
      origin: テスト用の画面のURL,
    });
  };

  return { auth, 送られたメール, ログインする };
};
