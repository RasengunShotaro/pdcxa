import { describe, expect, it } from "vitest";
import { createAuthTestServer } from "./auth-test-server";
import { createSignInFlow } from "./sign-in-requests";

describe("createSignInFlow", () => {
  it("ログイン用のコードを、入力されたアドレスへ要求する", async () => {
    const { client, requests } = createAuthTestServer({
      status: 200,
      body: { success: true },
    });

    const result = await createSignInFlow(client).sendCode("taro@example.com");

    expect(result).toEqual({ ok: true });
    expect(requests).toEqual([
      {
        method: "POST",
        path: "/api/auth/email-otp/send-verification-otp",
        body: { email: "taro@example.com", type: "sign-in" },
      },
    ]);
  });

  it("コードの要求が多すぎると断られたことを伝える", async () => {
    const { client } = createAuthTestServer({
      status: 429,
      body: { code: "TOO_MANY_MAIL_REQUESTS", message: "Too many" },
    });

    const result = await createSignInFlow(client).sendCode("taro@example.com");

    expect(result).toEqual({ ok: false, reason: "tooMany" });
  });

  it("メールに届いたコードでログインする", async () => {
    const { client, requests } = createAuthTestServer({
      status: 200,
      body: { token: "token", user: { id: "user_a" } },
    });

    const result = await createSignInFlow(client).signInWithCode({
      email: "taro@example.com",
      code: "012345",
    });

    expect(result).toEqual({ ok: true });
    expect(requests).toEqual([
      {
        method: "POST",
        path: "/api/auth/sign-in/email-otp",
        body: { email: "taro@example.com", otp: "012345" },
      },
    ]);
  });

  it("違うコードだと断られたことを伝える", async () => {
    const { client } = createAuthTestServer({
      status: 400,
      body: { code: "INVALID_OTP", message: "Invalid OTP" },
    });

    const result = await createSignInFlow(client).signInWithCode({
      email: "taro@example.com",
      code: "000000",
    });

    expect(result).toEqual({ ok: false, reason: "incorrectCode" });
  });

  it.each([
    ["サーバーが断った", { status: 500 }],
    ["通信できない", "offline"],
  ] as const)(
    "%sときのパスキーのログインは、例外にせず失敗として返す",
    async (_, reply) => {
      const { client } = createAuthTestServer(reply);

      expect(await createSignInFlow(client).signInWithPasskey()).toEqual({
        ok: false,
      });
    },
  );
});
