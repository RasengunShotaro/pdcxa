import { describe, expect, it } from "vitest";
import { 招待のトークンを除いたURL } from "./invitation-url";

describe("招待のトークンを除いたURL", () => {
  it("トークンだけが付いた URL は、付いていない形になる", () => {
    expect(
      招待のトークンを除いたURL("https://pdcxa.com/signup?token=abc_-123"),
    ).toBe("https://pdcxa.com/signup");
  });

  it("トークンのほかに付いているものは残す", () => {
    expect(
      招待のトークンを除いたURL(
        "https://pdcxa.com/signup?token=abc&from=mail#form",
      ),
    ).toBe("https://pdcxa.com/signup?from=mail#form");
  });
});
