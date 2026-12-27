import { describe, expect, it } from "vitest";
import { 招待を確かめた結果から画面を決める } from "./signup-state";

describe("招待を確かめた結果から画面を決める", () => {
  it("使える招待なら、招待先のアドレスで登録に進む", () => {
    expect(
      招待を確かめた結果から画面を決める({
        ok: true,
        email: "hanako@example.com",
      }),
    ).toEqual({ status: "ready", email: "hanako@example.com" });
  });

  it("使えない招待なら、使えないと伝える", () => {
    expect(
      招待を確かめた結果から画面を決める({
        ok: false,
        reason: "invalidInvitation",
      }),
    ).toEqual({ status: "invalidInvitation" });
  });

  it.each(["offline", "unknown"] as const)(
    "%s で確かめられなければ、使えない招待とは区別する",
    (reason) => {
      expect(招待を確かめた結果から画面を決める({ ok: false, reason })).toEqual(
        {
          status: "checkFailed",
          reason,
        },
      );
    },
  );
});
