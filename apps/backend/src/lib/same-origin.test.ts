import { Hono } from "hono";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { 同一オリジンMiddleware } from "./same-origin";

const app = new Hono()
  .use("*", 同一オリジンMiddleware)
  .all("*", (c) => c.text("届いた"));

const 要求する = async ({
  method,
  origin,
}: {
  method: string;
  origin?: string;
}) => {
  const { status } = await app.request("https://app.example.com/api/pd/like", {
    method,
    headers: origin === undefined ? {} : { origin },
  });
  return status;
};

describe("同一オリジンMiddleware", () => {
  beforeEach(() => {
    vi.stubEnv("APP_URL", "https://app.example.com/");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(["POST", "PUT", "PATCH", "DELETE"])(
    "画面からの %s は通す",
    async (method) => {
      expect(
        await 要求する({ method, origin: "https://app.example.com" }),
      ).toBe(200);
    },
  );

  it.each([
    ["別のサイト", "https://evil.example.net"],
    ["名前の前半が同じサイト", "https://app.example.com.evil.net"],
    ["暗号化されていない同じ名前のサイト", "http://app.example.com"],
    ["番号の違うポート", "https://app.example.com:8443"],
    ["下位のドメイン", "https://dev.app.example.com"],
    ["送信元を隠した要求", "null"],
    ["送信元の無い要求", undefined],
  ])("%sからの書き込みは断る", async (_, origin) => {
    expect(await 要求する({ method: "POST", origin })).toBe(403);
  });

  it.each(["GET", "HEAD"])(
    "読むだけの %s は、送信元が無くても通す",
    async (method) => {
      expect(await 要求する({ method })).toBe(200);
    },
  );

  it("画面の URL が設定されていなければ、書き込みを通さない", async () => {
    vi.stubEnv("APP_URL", "");
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(
      await 要求する({ method: "POST", origin: "https://app.example.com" }),
    ).toBe(500);

    vi.restoreAllMocks();
  });
});
