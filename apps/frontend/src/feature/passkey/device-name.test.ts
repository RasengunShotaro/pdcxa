import { describe, expect, it } from "vitest";
import { 端末の名前を作る } from "./device-name";

describe("端末の名前を作る", () => {
  it.each([
    {
      userAgent:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
      expected: "Mac の Chrome",
    },
    {
      userAgent:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15",
      expected: "Mac の Safari",
    },
    {
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1",
      expected: "iPhone の Safari",
    },
    {
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1",
      expected: "iPhone の Chrome",
    },
    {
      userAgent:
        "Mozilla/5.0 (iPad; CPU OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/146.0 Mobile/15E148 Safari/605.1.15",
      expected: "iPad の Firefox",
    },
    {
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0",
      expected: "Windows の Edge",
    },
    {
      userAgent:
        "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36",
      expected: "Android の Chrome",
    },
    {
      userAgent:
        "Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0",
      expected: "Linux の Firefox",
    },
  ])(
    "端末とブラウザの種類から「$expected」と名付ける",
    ({ userAgent, expected }) => {
      expect(端末の名前を作る(userAgent)).toBe(expected);
    },
  );

  it.each([
    { reason: "何も分からない", userAgent: "" },
    {
      reason: "端末の種類が分からない",
      userAgent: "Mozilla/5.0 (PlayStation 5) Chrome/143.0.0.0 Safari/537.36",
    },
    {
      reason: "ブラウザの種類が分からない",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
    },
  ])("$reasonときは「この端末」と名付ける", ({ userAgent }) => {
    expect(端末の名前を作る(userAgent)).toBe("この端末");
  });
});
