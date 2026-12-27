import { describe, expect, it } from "vitest";
import { createAuthTestServer } from "./auth-test-server";
import { createFetchSignedInUserId } from "./signed-in-user-id";

const aSession = (userId: string) => ({
  session: {
    id: "session_1",
    token: "token",
    userId,
    expiresAt: "2027-01-26T00:00:00.000Z",
    createdAt: "2026-12-27T00:00:00.000Z",
    updatedAt: "2026-12-27T00:00:00.000Z",
  },
  user: {
    id: userId,
    email: "taro@example.com",
    emailVerified: true,
    name: "Taro",
    createdAt: "2026-12-27T00:00:00.000Z",
    updatedAt: "2026-12-27T00:00:00.000Z",
  },
});

describe("createFetchSignedInUserId", () => {
  it("今ログインしている人を返す", async () => {
    const { client } = createAuthTestServer({
      status: 200,
      body: aSession("user_b"),
    });

    expect(await createFetchSignedInUserId(client)()).toBe("user_b");
  });

  it("端末に残る控えではなく、サーバーの記録で確かめる", async () => {
    const { client, requests } = createAuthTestServer({
      status: 200,
      body: aSession("user_b"),
    });

    await createFetchSignedInUserId(client)();

    expect(requests[0].path).toBe(
      "/api/auth/get-session?disableCookieCache=true",
    );
  });

  it("ログインしていなければ null を返す", async () => {
    const { client } = createAuthTestServer({ status: 200, body: null });

    expect(await createFetchSignedInUserId(client)()).toBeNull();
  });

  it.each([
    ["通信できない", "offline"],
    ["サーバーの失敗", { status: 500 }],
  ] as const)(
    "%sときは、ログインしていないことにせず失敗にする",
    async (_, reply) => {
      const { client } = createAuthTestServer(reply);

      await expect(createFetchSignedInUserId(client)()).rejects.toThrow();
    },
  );
});
