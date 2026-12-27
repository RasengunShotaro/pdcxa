import { Effect, Layer, ManagedRuntime } from "effect";
import { Hono } from "hono";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DatabaseError } from "#/domain/errors";
import { RePdRepository } from "#/domain/repd/repository";
import { UserDirectory } from "#/domain/user/service";
import { rePdApp } from "./app";

vi.mock("#/infrastructure/runtime", () => ({
  runtime: ManagedRuntime.make(
    Layer.mergeAll(
      Layer.mock(RePdRepository, {
        作成する: () =>
          Effect.fail(new DatabaseError({ message: "保存できない" })),
      }),
      Layer.mock(UserDirectory, {
        ユーザー名一覧で取得する: () =>
          Effect.fail(new DatabaseError({ message: "接続できない" })),
      }),
    ),
  ),
}));

const app = new Hono()
  .use("*", async (c, next) => {
    c.set("userId", "author");
    await next();
  })
  .route("/repd", rePdApp);

const RePdを投稿する = (content: string) =>
  app.request("/repd/create", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      pdId: "0190d2c0-0000-7000-8000-000000000001",
      content,
    }),
  });

describe("POST /repd/create", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("メンションの宛先を読み取れないときは 503 で断る", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});

    const response = await RePdを投稿する("@taro どう思う？");

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      message: "メンションの宛先を確認できませんでした",
    });
  });

  it("保存に失敗したときは、宛先を確認できないとは伝えない", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await RePdを投稿する("いいね");

    expect(response.status).toBe(500);
  });
});
