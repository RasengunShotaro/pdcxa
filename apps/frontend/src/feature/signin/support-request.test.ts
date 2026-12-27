import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api-error";
import { createSendSupportRequest } from "./support-request";

const INPUT = { email: "taro@example.com", message: "ログインできません" };

describe("問い合わせの送信", () => {
  it("入力したメールアドレスとお問い合わせ内容を送る", async () => {
    const received: unknown[] = [];

    const result = await createSendSupportRequest(async (body) => {
      received.push(body);
    })(INPUT);

    expect(result).toEqual({ ok: true });
    expect(received).toEqual([
      { email: "taro@example.com", message: "ログインできません" },
    ]);
  });

  it.each([
    { failure: new ApiError(429), reason: "tooMany" },
    { failure: new ApiError(400), reason: "unknown" },
    { failure: new ApiError(404), reason: "unknown" },
    { failure: new ApiError(500), reason: "unknown" },
    { failure: new TypeError("Failed to fetch"), reason: "offline" },
  ])(
    "$failure.message のときは $reason と伝える",
    async ({ failure, reason }) => {
      const result = await createSendSupportRequest(() =>
        Promise.reject(failure),
      )(INPUT);

      expect(result).toEqual({ ok: false, reason });
    },
  );
});
