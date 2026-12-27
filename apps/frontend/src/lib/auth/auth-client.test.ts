import { describe, expect, it } from "vitest";
import { createAuthApi } from "./auth-client";
import { createAuthTestServer } from "./auth-test-server";

describe("createAuthApi", () => {
  it("通信できないときは例外にせず、オフラインの失敗として返す", async () => {
    const { client } = createAuthTestServer("offline");

    const { error } = await client.getSession();

    expect(error).toMatchObject({ code: "OFFLINE" });
  });

  it("応答の途中で通信が切れても、オフラインの失敗として返す", async () => {
    const client = createAuthApi({
      send: async () =>
        new Response(
          new ReadableStream({
            start: (controller) => controller.error(new TypeError("aborted")),
          }),
        ),
      onSessionExpired: () => undefined,
    });

    const { error } = await client.getSession();

    expect(error).toMatchObject({ code: "OFFLINE" });
  });

  it("ログインが要る操作を 401 で断られたら、ログイン切れを知らせる", async () => {
    const { client, expirations } = createAuthTestServer({
      status: 401,
      body: { code: "UNAUTHORIZED", message: "Unauthorized" },
    });

    await client.$fetch("/passkey/list-user-passkeys");

    expect(expirations).toEqual(["expired"]);
  });

  it.each(["/passkey/verify-authentication", "/sign-in/email-otp"])(
    "ログインそのものの失敗 %s は、ログイン切れとして扱わない",
    async (path) => {
      const { client, expirations } = createAuthTestServer({
        status: 401,
        body: { code: "PASSKEY_NOT_FOUND", message: "Passkey not found" },
      });

      await client.$fetch(path, { method: "POST", body: {} });

      expect(expirations).toEqual([]);
    },
  );
});
