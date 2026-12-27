import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { oneTimeCodeSchema } from "./one-time-code";

describe("確認コードの入力前チェック", () => {
  it("6桁の数字を受け付ける", () => {
    const result = v.safeParse(oneTimeCodeSchema, { code: "012345" });

    expect(result.success).toBe(true);
  });

  it.each(["", "12345", "12345a"])("「%s」を拒否する", (code) => {
    const result = v.safeParse(oneTimeCodeSchema, { code });

    expect(result.success).toBe(false);
  });
});
