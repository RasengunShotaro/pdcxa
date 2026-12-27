import { afterEach, describe, expect, it } from "vitest";
import { 案内を後にした日時 } from "./prompt-postponed";

const STORAGE_KEY = "pdcxa.passkey-prompt-postponed-at";

describe("案内を後にした日時", () => {
  afterEach(() => localStorage.clear());

  it("「あとで」を選んだことが無ければ日時は無い", () => {
    expect(案内を後にした日時.読む()).toBeNull();
  });

  it("「あとで」を選んだ日時を次に開いたときも覚えている", () => {
    案内を後にした日時.残す(new Date("2027-01-01T09:00:00.000Z"));

    expect(案内を後にした日時.読む()).toEqual(
      new Date("2027-01-01T09:00:00.000Z"),
    );
  });

  it("日時として読めない記録は、選んだことが無いものとして扱う", () => {
    localStorage.setItem(STORAGE_KEY, "こわれた値");

    expect(案内を後にした日時.読む()).toBeNull();
  });
});
