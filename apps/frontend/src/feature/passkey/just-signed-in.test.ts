import { afterEach, describe, expect, it } from "vitest";
import { メールでログインした直後の印 } from "./just-signed-in";

describe("メールでログインした直後の印", () => {
  afterEach(() => sessionStorage.clear());

  it("ログインしていなければ印は無い", () => {
    expect(メールでログインした直後の印.ある()).toBe(false);
  });

  it("付けると印がある", () => {
    メールでログインした直後の印.付ける();

    expect(メールでログインした直後の印.ある()).toBe(true);
  });

  it("消すと印が無くなる", () => {
    メールでログインした直後の印.付ける();

    メールでログインした直後の印.消す();

    expect(メールでログインした直後の印.ある()).toBe(false);
  });

  it("タブを閉じた後まで残る場所には記録しない", () => {
    localStorage.clear();

    メールでログインした直後の印.付ける();

    expect(localStorage).toHaveLength(0);
  });
});
