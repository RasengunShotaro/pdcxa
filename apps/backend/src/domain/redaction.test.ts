import { describe, expect, it } from "vitest";
import { 秘密を伏せる } from "./redaction";

describe("秘密を伏せる", () => {
  it("メールアドレスとコードとトークンを伏せる", () => {
    const text =
      "to=taro@example.com code=482913 token=AbCdEfGhIjKlMnOpQrStUvWxYz012345";

    expect(秘密を伏せる(text)).toBe(
      "to=[伏せた値] code=[伏せた値] token=[伏せた値]",
    );
  });

  it("DB に渡した値の並びを、まるごと落とす", () => {
    expect(秘密を伏せる("Failed query: select 1\nparams: 太郎,42")).toBe(
      "Failed query: select 1",
    );
  });

  it("6 桁でない数字は残す", () => {
    expect(秘密を伏せる("5 回、20270110 に失敗")).toBe("5 回、20270110 に失敗");
  });
});
