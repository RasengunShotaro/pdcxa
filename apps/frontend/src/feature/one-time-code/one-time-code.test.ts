import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { oneTimeCodeSchema } from "./one-time-code";

describe("確認コードの入力前チェック", () => {
  it("6桁の数字を受け付ける", () => {
    const result = v.safeParse(oneTimeCodeSchema, { code: "012345" });

    expect(result.success).toBe(true);
  });

  it.each(["", "12345", "1234567", "12345a"])(
    "6桁の数字でない「%s」は理由を添えて断る",
    (code) => {
      const result = v.safeParse(oneTimeCodeSchema, { code });

      expect(result.issues?.[0]?.message).toBe(
        "確認コードは6桁の数字で入力してください",
      );
    },
  );
});
