import { describe, expect, it, vi } from "vitest";
import server from "#/index";

vi.mock("@clerk/hono", () => ({
  clerkMiddleware: () => (_: unknown, next: () => Promise<void>) => next(),
  getAuth: () => ({ userId: null }),
}));

const 本文が空の要求 = (path: string) =>
  server.fetch(
    new Request(`https://api.example.com${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    }),
  );

describe("ログインしていない人の要求", () => {
  it("窓口は、ログインを求めずに入力を確かめる", async () => {
    const response = await 本文が空の要求("/support/request");

    expect(response.status).toBe(400);
  });

  it("窓口のほかは、ログインを求める", async () => {
    const response = await 本文が空の要求("/invitation/create");

    expect(response.status).toBe(401);
  });
});
