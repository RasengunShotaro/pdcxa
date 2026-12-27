import { afterEach, describe, expect, it } from "vitest";
import { キャレット位置を測る } from "./caret-position";

const 入力欄を置く = (value: string): HTMLTextAreaElement => {
  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.style.cssText =
    "position:fixed;left:40px;top:30px;width:200px;height:60px;padding:10px;border:2px solid;font:16px/20px monospace;box-sizing:border-box;resize:none";
  document.body.appendChild(textarea);
  return textarea;
};

afterEach(() => {
  document.body.replaceChildren();
});

describe("キャレット位置を測る", () => {
  it("先頭の文字は枠線と余白の内側にある", () => {
    const textarea = 入力欄を置く("@ta");

    const rect = キャレット位置を測る({ textarea, index: 0 });

    expect(rect).toMatchObject({ left: 52, top: 42, height: 20 });
  });

  it("改行した後の文字は1行下にある", () => {
    const textarea = 入力欄を置く("一行目\n@ta");

    const rect = キャレット位置を測る({ textarea, index: 4 });

    expect(rect).toMatchObject({ left: 52, top: 62 });
  });

  it("欄の中をスクロールした分だけ上にずれる", () => {
    const textarea = 入力欄を置く("1\n2\n3\n@ta");
    textarea.scrollTop = 40;

    const rect = キャレット位置を測る({ textarea, index: 6 });

    expect(rect.top).toBe(62);
  });

  it("測り終えたら画面に何も残さない", () => {
    const textarea = 入力欄を置く("@ta");

    キャレット位置を測る({ textarea, index: 0 });

    expect([...document.body.children]).toEqual([textarea]);
  });
});
