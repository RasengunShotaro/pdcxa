import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import server from "#/index";

const 本文が空の要求 = (path: string) =>
  server.fetch(
    new Request(`https://app.example.com${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://app.example.com",
      },
      body: "{}",
    }),
    { AUTH_MAIL_LIMIT: { limit: async () => ({ success: true }) } },
  );

describe("ログインしていない人の要求", () => {
  beforeEach(() => {
    vi.stubEnv("APP_URL", "https://app.example.com");
    vi.stubEnv(
      "BETTER_AUTH_SECRET",
      "test-only-secret-0123456789-abcdefghijklmnop",
    );
    vi.stubEnv("RESEND_API_KEY", "test-only-api-key");
    vi.stubEnv("SUPPORT_NOTIFY_ADDRESS", "staff@example.com");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("窓口は、ログインを求めずに入力を確かめる", async () => {
    const response = await 本文が空の要求("/api/support/request");

    expect(response.status).toBe(400);
  });

  it("窓口のほかは、ログインを求める", async () => {
    const response = await 本文が空の要求("/api/invitation/create");

    expect(response.status).toBe(401);
  });
});
