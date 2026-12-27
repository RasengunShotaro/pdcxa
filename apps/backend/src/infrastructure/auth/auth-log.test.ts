import { DrizzleQueryError } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { 秘密を伏せた記録 } from "./auth-log";

describe("秘密を伏せた記録", () => {
  it("DB の失敗は、渡した値を除き、文と失敗の種類だけを残す", () => {
    const cause = Object.assign(new Error("connection closed"), {
      code: "08006",
    });
    const error = new DrizzleQueryError(
      'select "id" from "users" where "email" = $1',
      ["taro@example.com"],
      cause,
    );

    expect(秘密を伏せた記録({ message: "失敗した", details: [error] })).toBe(
      '失敗した | Error: Failed query: select "id" from "users" where "email" = $1 | Error 08006: connection closed',
    );
  });

  it("文の中のメールアドレスとコードとトークンを伏せる", () => {
    const message =
      "to=taro@example.com code=482913 token=AbCdEfGhIjKlMnOpQrStUvWxYz012345";

    expect(秘密を伏せた記録({ message })).toBe(
      "to=[伏せた値] code=[伏せた値] token=[伏せた値]",
    );
  });

  it("中身の分からない値は、出さずに省いたことだけを残す", () => {
    const details = [{ email: "taro@example.com" }];

    expect(秘密を伏せた記録({ message: "失敗した", details })).toBe(
      "失敗した | [省略]",
    );
  });
});
