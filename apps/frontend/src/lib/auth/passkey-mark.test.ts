import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { パスキーの印 } from "./passkey-mark";

const 本来の保存先 = Object.getOwnPropertyDescriptor(window, "localStorage");

const 保存先を使えなくする = () => {
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    get: () => {
      throw new DOMException("denied", "SecurityError");
    },
  });
};

const 保存先を元に戻す = () => {
  if (本来の保存先) {
    Object.defineProperty(window, "localStorage", 本来の保存先);
  }
};

describe("パスキーの印", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    保存先を元に戻す();
    window.localStorage.clear();
  });

  it("一度も付けていない端末には無い", () => {
    expect(パスキーの印.ある()).toBe(false);
  });

  it("付けると、その端末に残る", () => {
    パスキーの印.付ける();

    expect(パスキーの印.ある()).toBe(true);
  });

  it("消すと、付けた印が無くなる", () => {
    パスキーの印.付ける();

    パスキーの印.消す();

    expect(パスキーの印.ある()).toBe(false);
  });

  it("端末に保存できないときは、印が無いものとして扱う", () => {
    パスキーの印.付ける();
    保存先を使えなくする();

    expect(パスキーの印.ある()).toBe(false);
  });

  it("端末に保存できなくても、印を付ける操作で止まらない", () => {
    保存先を使えなくする();

    expect(() => パスキーの印.付ける()).not.toThrow();
  });

  it("端末に保存できなくても、印を消す操作で止まらない", () => {
    保存先を使えなくする();

    expect(() => パスキーの印.消す()).not.toThrow();
  });
});
