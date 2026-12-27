import { describe, expect, it } from "vitest";
import { decidePageAccess } from "./page-access";

describe("decidePageAccess", () => {
  it.each(["/", "/profile", "/pd/1", "/signin-help", "/apiary"])(
    "ログインしていない人が %s を開くと、ログイン画面へ送る",
    (pathname) => {
      expect(decidePageAccess({ pathname, hasSession: false })).toBe(
        "toSignIn",
      );
    },
  );

  it.each(["/signin", "/signup"])(
    "ログインしていない人でも %s は開ける",
    (pathname) => {
      expect(decidePageAccess({ pathname, hasSession: false })).toBe("allow");
    },
  );

  it.each(["/", "/signin", "/signup"])(
    "無効かもしれない cookie が残る人を %s から動かさず、往復させない",
    (pathname) => {
      expect(decidePageAccess({ pathname, hasSession: true })).toBe("allow");
    },
  );

  it.each(["/signin/reset-password", "/signin/reset-password/step2"])(
    "廃止したパスワード再設定の画面 %s は、ログイン画面へ送る",
    (pathname) => {
      expect(decidePageAccess({ pathname, hasSession: true })).toBe("toSignIn");
    },
  );

  it("ログインしていない人の API への要求は、画面へ送らずに通す", () => {
    expect(
      decidePageAccess({
        pathname: "/api/auth/get-session",
        hasSession: false,
      }),
    ).toBe("allow");
  });
});
