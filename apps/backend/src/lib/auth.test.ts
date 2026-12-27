import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// 初回の読み込みは重く、テストの中で行うと制限時間を超えることがある
import "./auth";

describe("認証を取得する", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    { 足りない: "APP_URL", ある: "BETTER_AUTH_SECRET", 値: "secret-value" },
    { 足りない: "BETTER_AUTH_SECRET", ある: "APP_URL", 値: "https://a.test" },
  ])(
    "読み込んだだけでは失敗せず、使うときに足りない名前だけを伝える: %o",
    async ({ 足りない, ある, 値 }) => {
      vi.stubEnv(足りない, "");
      vi.stubEnv(ある, 値);
      const { 認証を取得する } = await import("./auth");

      expect(() => 認証を取得する()).toThrow(
        new Error(`${足りない} が設定されていない`),
      );
    },
  );

  it("何度使っても、同じ 1 つを返す", async () => {
    vi.stubEnv("APP_URL", "https://app.example.com");
    vi.stubEnv("BETTER_AUTH_SECRET", "test-only-secret-0123456789-abcdefghijk");
    const { 認証を取得する } = await import("./auth");

    expect(認証を取得する()).toBe(認証を取得する());
  });
});
