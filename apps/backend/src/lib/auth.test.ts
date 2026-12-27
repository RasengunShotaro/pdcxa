import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// 初回の読み込みは重く、テストの中で行うと制限時間を超えることがある
import "./auth";

const 環境変数をそろえる = () => {
  vi.stubEnv("APP_URL", "https://app.example.com");
  vi.stubEnv("BETTER_AUTH_SECRET", "test-only-secret-0123456789-abcdefghijk");
  vi.stubEnv("RESEND_API_KEY", "test-only-api-key");
  vi.stubEnv("SUPPORT_NOTIFY_ADDRESS", "staff@example.com");
};

describe("認証を取得する", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    "APP_URL",
    "BETTER_AUTH_SECRET",
    "RESEND_API_KEY",
    "SUPPORT_NOTIFY_ADDRESS",
  ])(
    "読み込んだだけでは失敗せず、使うときに足りない名前だけを伝える: %s",
    async (足りない) => {
      環境変数をそろえる();
      vi.stubEnv(足りない, " ");
      const { 認証を取得する } = await import("./auth");

      expect(() => 認証を取得する()).toThrow(
        new Error(`${足りない} が設定されていない`),
      );
    },
  );

  it("足りないものが 2 つあれば、両方の名前を伝える", async () => {
    環境変数をそろえる();
    vi.stubEnv("APP_URL", "");
    vi.stubEnv("SUPPORT_NOTIFY_ADDRESS", "");
    const { 認証を取得する } = await import("./auth");

    expect(() => 認証を取得する()).toThrow(
      new Error("APP_URL、SUPPORT_NOTIFY_ADDRESS が設定されていない"),
    );
  });

  it("何度使っても、同じ 1 つを返す", async () => {
    環境変数をそろえる();
    const { 認証を取得する } = await import("./auth");

    expect(認証を取得する()).toBe(認証を取得する());
  });
});
