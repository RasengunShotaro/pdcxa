import { describe, expect, it } from "vitest";
import { 端末の種類を見分ける } from "./passkey-section-device";

describe("パスキーの名前からの端末の見分け", () => {
  it.each([
    ["iPhone の Safari", "phone"],
    ["Android の Chrome", "phone"],
    ["Mac の Chrome", "computer"],
    ["Windows の Edge", "computer"],
  ] as const)("「%s」の種類が分かる", (name, expected) => {
    expect(端末の種類を見分ける(name)).toBe(expected);
  });

  it.each(["この端末", "仕事用", null])(
    "「%s」は種類を決めつけない",
    (name) => {
      expect(端末の種類を見分ける(name)).toBe("unknown");
    },
  );
});
