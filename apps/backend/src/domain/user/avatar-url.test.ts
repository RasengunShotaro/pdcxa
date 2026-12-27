import { describe, expect, it } from "vitest";
import { アイコンのURLを作る } from "./avatar-url";

describe("アイコンのURLを作る", () => {
  it("保存したファイル名から、アイコンを配る URL を作る", () => {
    expect(アイコンのURLを作る("0f3c.jpg")).toBe("/api/avatar/0f3c.jpg");
  });

  it("アイコンを設定していない人には URL を作らない", () => {
    expect(アイコンのURLを作る(null)).toBeNull();
  });
});
