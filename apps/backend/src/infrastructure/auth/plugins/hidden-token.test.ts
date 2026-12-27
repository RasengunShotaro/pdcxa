import { createAuthClient } from "better-auth/client";
import { emailOTPClient } from "better-auth/client/plugins";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { passkeys, sessions } from "#/db/schema";
import type { DbClient } from "#/lib/db";
import {
  テスト用の画面のURL,
  テスト用の認証,
  届いたコード,
  発行されたcookie,
} from "#/utils/test/auth";
import {
  コードでログインする,
  コードを要求する,
  呼ぶ,
  認証のテストデータ,
} from "#/utils/test/auth-scenario";
import { テスト用の端末を作る } from "#/utils/test/passkey";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
} from "#/utils/test/setup-db";

const ctx: { db?: DbClient } = {};

const テストDB = (): DbClient => {
  if (!ctx.db) {
    throw new Error("テストDBが起動していない");
  }
  return ctx.db;
};

const { 利用者を登録する, パスキーを登録する } = 認証のテストデータ(テストDB);

const 発行されたトークン = async (): Promise<string> => {
  const [session] = await テストDB().select().from(sessions);
  if (!session) {
    throw new Error("セッションが無い");
  }
  return session.token;
};

describe("セッションのトークンを応答に出さない", () => {
  beforeAll(async () => {
    ctx.db = await テストDBを起動する();
  });

  beforeEach(async () => {
    await テストDBをリセットする(テストDB());
    await 利用者を登録する("taro");
  });

  afterAll(async () => {
    await テストDBを削除する();
  });

  it("メールのコードでのログインは、本人の情報だけを本文で返し、トークンは cookie だけで渡す", async () => {
    const { auth, 送られたメール } = テスト用の認証(テストDB());
    const email = "taro@example.com";
    await コードを要求する({ auth, email });

    const { status, body, response } = await コードでログインする({
      auth,
      email,
      otp: 届いたコード({ 送られたメール, to: email }),
    });

    const トークン = await 発行されたトークン();
    expect([status, body]).toEqual([
      200,
      { user: expect.objectContaining({ id: "taro", email }) },
    ]);
    expect(JSON.stringify(body)).not.toContain(トークン);
    expect(発行されたcookie(response)).toContain(トークン);
  });

  it("パスキーでのログインは、本人の情報だけを本文で返し、トークンは cookie だけで渡す", async () => {
    const 端末 = テスト用の端末を作る();
    await パスキーを登録する({ id: "taro-key", userId: "taro" });
    await テストDB()
      .update(passkeys)
      .set({ publicKey: 端末.公開鍵, credentialID: "dGFyby1rZXk" })
      .where(eq(passkeys.id, "taro-key"));
    const { auth } = テスト用の認証(テストDB());
    const 準備 = await 呼ぶ({
      auth,
      method: "GET",
      path: "/passkey/generate-authenticate-options",
    });

    const { status, body, response } = await 呼ぶ({
      auth,
      path: "/passkey/verify-authentication",
      headers: { cookie: 発行されたcookie(準備.response) },
      body: {
        response: 端末.署名する({
          credentialId: "dGFyby1rZXk",
          challenge: String(Reflect.get(Object(準備.body), "challenge")),
          origin: テスト用の画面のURL,
        }),
      },
    });

    const トークン = await 発行されたトークン();
    expect([status, body]).toEqual([
      200,
      {
        user: expect.objectContaining({
          id: "taro",
          email: "taro@example.com",
        }),
      },
    ]);
    expect(JSON.stringify(body)).not.toContain(トークン);
    expect(発行されたcookie(response)).toContain(トークン);
  });

  it("画面の部品からログインしても、成功として扱われる", async () => {
    const { auth, 送られたメール } = テスト用の認証(テストDB());
    const email = "taro@example.com";
    await コードを要求する({ auth, email });
    const client = createAuthClient({
      baseURL: テスト用の画面のURL,
      basePath: "/api/auth",
      plugins: [emailOTPClient()],
      fetchOptions: {
        customFetchImpl: async (input, init) => {
          const headers = new Headers(init?.headers);
          headers.set("origin", テスト用の画面のURL);
          return auth.handler(new Request(input, { ...init, headers }));
        },
      },
    });

    const { data, error } = await client.signIn.emailOtp({
      email,
      otp: 届いたコード({ 送られたメール, to: email }),
    });

    expect({ data, error }).toEqual({
      data: { user: expect.objectContaining({ id: "taro" }) },
      error: null,
    });
  });
});
