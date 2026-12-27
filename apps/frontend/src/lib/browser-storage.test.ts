import { afterEach, describe, expect, it, vi } from "vitest";
import { createStoredValue } from "./browser-storage";

const KEY = "browser-storage-test";

const aStoredValue = () =>
  createStoredValue({ kind: "localStorage", key: KEY });

const rejectStorage = () => {
  throw new Error("SecurityError");
};

describe("ブラウザに残す値", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.removeItem(KEY);
  });

  it("書いた値を読み、消すと無くなる", () => {
    const stored = aStoredValue();

    stored.write("1");
    const written = stored.read();
    stored.remove();

    expect(written).toBe("1");
    expect(stored.read()).toBeNull();
  });

  it("ブラウザが保存を禁じていても、値が無いものとして動き続ける", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(rejectStorage);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(rejectStorage);
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(rejectStorage);
    const stored = aStoredValue();

    expect(() => stored.write("1")).not.toThrow();
    expect(stored.read()).toBeNull();
    expect(() => stored.remove()).not.toThrow();
    vi.restoreAllMocks();
  });
});
