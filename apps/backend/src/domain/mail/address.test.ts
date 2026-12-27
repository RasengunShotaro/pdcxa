import { describe, expect, it } from "vitest";
import { メールアドレスをそろえる } from "./address";

describe("メールアドレスをそろえる", () => {
  it("大文字と前後の空白をそろえる", () => {
    expect(メールアドレスをそろえる("  Taro@Example.COM ")).toBe(
      "taro@example.com",
    );
  });
});
