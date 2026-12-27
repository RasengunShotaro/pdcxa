import { describe, expect, it } from "vitest";
import { createAuthTestServer } from "@/lib/auth/auth-test-server";
import { createInvitationFlow } from "./invitation-requests";

describe("createInvitationFlow", () => {
  it("招待されたメールアドレスを返す", async () => {
    const { client } = createAuthTestServer({
      status: 200,
      body: { email: "hanako@example.com" },
    });

    const result =
      await createInvitationFlow(client).checkInvitation("secret-token");

    expect(result).toEqual({ ok: true, email: "hanako@example.com" });
  });

  it("招待のトークンは本文だけで送り、URL に載せない", async () => {
    const { client, requests } = createAuthTestServer({
      status: 200,
      body: { email: "hanako@example.com" },
    });

    await createInvitationFlow(client).checkInvitation("secret-token");

    expect(requests).toEqual([
      {
        method: "POST",
        path: "/api/auth/invitation/check",
        body: { token: "secret-token" },
      },
    ]);
  });

  it("使えない招待だと伝える", async () => {
    const { client } = createAuthTestServer({
      status: 400,
      body: { code: "INVITATION_INVALID", message: "Invalid invitation" },
    });

    const result =
      await createInvitationFlow(client).checkInvitation("secret-token");

    expect(result).toEqual({ ok: false, reason: "invalidInvitation" });
  });

  it("メールアドレスの無い応答は、使える招待として扱わない", async () => {
    const { client } = createAuthTestServer({ status: 200, body: {} });

    const result =
      await createInvitationFlow(client).checkInvitation("secret-token");

    expect(result).toEqual({ ok: false, reason: "unknown" });
  });

  it("入力した表示名と ID で登録する", async () => {
    const { client, requests } = createAuthTestServer({
      status: 200,
      body: { success: true },
    });

    const result = await createInvitationFlow(client).acceptInvitation({
      token: "secret-token",
      displayName: "山田 花子",
      userName: "hanako",
    });

    expect(result).toEqual({ ok: true });
    expect(requests).toEqual([
      {
        method: "POST",
        path: "/api/auth/invitation/accept",
        body: {
          token: "secret-token",
          displayName: "山田 花子",
          userName: "hanako",
        },
      },
    ]);
  });

  it("ID がほかの人に使われていることを伝える", async () => {
    const { client } = createAuthTestServer({
      status: 409,
      body: { code: "USER_NAME_TAKEN", message: "User name taken" },
    });

    const result = await createInvitationFlow(client).acceptInvitation({
      token: "secret-token",
      displayName: "山田 花子",
      userName: "hanako",
    });

    expect(result).toEqual({ ok: false, reason: "userNameTaken" });
  });
});
