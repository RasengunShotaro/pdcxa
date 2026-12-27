import { describe, expect, it } from "vitest";
import { createAuthTestServer } from "./auth-test-server";
import { createEmailChangeRequests } from "./email-change-requests";

describe("createEmailChangeRequests", () => {
  it("新しいアドレスへ確認コードを要求する", async () => {
    const { client, requests } = createAuthTestServer({
      status: 200,
      body: { success: true },
    });

    const result =
      await createEmailChangeRequests(client).sendCode("new@example.com");

    expect(result).toEqual({ ok: true });
    expect(requests).toEqual([
      {
        method: "POST",
        path: "/api/auth/email-otp/request-email-change",
        body: { newEmail: "new@example.com" },
      },
    ]);
  });

  it("届いたコードで新しいアドレスを確定する", async () => {
    const { client, requests } = createAuthTestServer({
      status: 200,
      body: { success: true },
    });

    const result = await createEmailChangeRequests(client).confirmCode({
      email: "new@example.com",
      code: "012345",
    });

    expect(result).toEqual({ ok: true });
    expect(requests).toEqual([
      {
        method: "POST",
        path: "/api/auth/email-otp/change-email",
        body: { newEmail: "new@example.com", otp: "012345" },
      },
    ]);
  });

  it("ほかの人が使っているアドレスだと断られたことを伝える", async () => {
    const { client } = createAuthTestServer({
      status: 409,
      body: { code: "EMAIL_TAKEN", message: "Email already in use" },
    });

    const result =
      await createEmailChangeRequests(client).sendCode("used@example.com");

    expect(result).toEqual({ ok: false, reason: "taken" });
  });

  it("コードの入力回数が上限に達したことを伝える", async () => {
    const { client } = createAuthTestServer({
      status: 403,
      body: { code: "TOO_MANY_ATTEMPTS", message: "Too many attempts" },
    });

    const result = await createEmailChangeRequests(client).confirmCode({
      email: "new@example.com",
      code: "000000",
    });

    expect(result).toEqual({ ok: false, reason: "tooManyAttempts" });
  });
});
