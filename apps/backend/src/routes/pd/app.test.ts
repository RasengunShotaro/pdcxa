import { Effect, Layer, ManagedRuntime } from "effect";
import { Hono } from "hono";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DatabaseError } from "#/domain/errors";
import { PdRepository } from "#/domain/pd/repository";
import { StorageService } from "#/domain/storage/service";
import { UserDirectory } from "#/domain/user/service";
import { pdApp } from "./app";

vi.mock("#/infrastructure/runtime", () => ({
  runtime: ManagedRuntime.make(
    Layer.mergeAll(
      Layer.mock(PdRepository, {
        作成する: () =>
          Effect.fail(new DatabaseError({ message: "保存できない" })),
      }),
      Layer.mock(StorageService, {
        GIF画像をアップロードする: () => Effect.succeed("a.gif"),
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
  .route("/pd", pdApp);

const 投稿する = ({
  path,
  content,
}: {
  readonly path: string;
  readonly content: string;
}) => {
  const form = new FormData();
  form.set("content", content);
  if (path === "/pd/create-gif") {
    form.set("image", new File(["GIF89a"], "a.gif", { type: "image/gif" }));
  }
  return app.request(path, { method: "POST", body: form }, { R2: {} });
};

describe.each(["/pd/create", "/pd/create-gif"])("POST %s", (path) => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("メンションの宛先を読み取れないときは 503 で断る", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});

    const response = await 投稿する({ path, content: "@taro どう思う？" });

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      message: "メンションの宛先を確認できませんでした",
    });
  });

  it("保存に失敗したときは、宛先を確認できないとは伝えない", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await 投稿する({ path, content: "いいね" });

    expect(response.status).toBe(500);
  });
});
