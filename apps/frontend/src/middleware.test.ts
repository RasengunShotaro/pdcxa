import { describe, expect, it, vi } from "vitest";
import { config } from "./middleware";

// next/server は __dirname を使い、テストを動かすブラウザでは読み込めない
vi.mock("next/server", () => ({ NextResponse: {} }));

const isGuarded = (pathname: string): boolean =>
  config.matcher.some((pattern) => new RegExp(`^${pattern}$`).test(pathname));

describe("ログインを確かめる範囲", () => {
  it.each([
    "/",
    "/signin",
    "/signin/reset-password",
    "/signup",
    "/profile",
    "/pd/018f5e8a-9c30-7a01-8000-000000000001",
    "/user/hanako",
    "/apiary",
  ])("画面 %s は、ログインを確かめてから出す", (pathname) => {
    expect(isGuarded(pathname)).toBe(true);
  });

  it.each([
    "/api/auth/get-session",
    "/api/pd",
    "/_next/static/chunks/main.js",
    "/_next/image",
    "/pdcxa.svg",
    "/favicon.ico",
    "/manifest.webmanifest",
  ])("API と配布物 %s は、ログインの有無で止めない", (pathname) => {
    expect(isGuarded(pathname)).toBe(false);
  });
});
