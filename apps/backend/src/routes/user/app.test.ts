import { Effect, Layer, ManagedRuntime } from "effect";
import { Hono } from "hono";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DatabaseError } from "#/domain/errors";
import { UserDirectory } from "#/domain/user/service";
import { userApp } from "./app";

vi.mock("#/infrastructure/runtime", () => ({
  runtime: ManagedRuntime.make(
    Layer.mock(UserDirectory, {
      文字列で探す: () =>
        Effect.fail(new DatabaseError({ message: "接続できない" })),
    }),
  ),
}));

const app = new Hono()
  .use("*", async (c, next) => {
    c.set("userId", "viewer");
    await next();
  })
  .route("/user", userApp);

describe("GET /user/search", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("利用者を読み取れないときは、原因を載せずに 503 で断る", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});

    const response = await app.request("/user/search?q=taro", undefined, {
      MENTION_SEARCH_LIMIT: { limit: async () => ({ success: true }) },
    });

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      message: "ユーザーを検索できませんでした",
    });
  });
});
