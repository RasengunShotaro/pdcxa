import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { InvalidProfileError } from "../errors";
import {
  プロフィールを検査する,
  ユーザー名を検査する,
  表示名を検査する,
} from "./profile";

describe("表示名を検査する", () => {
  it("前後の空白を除いて受け取る", () => {
    expect(表示名を検査する("　太郎 田中 \n")).toEqual(
      Result.succeed("太郎 田中"),
    );
  });

  it.each([
    ["1 文字", "あ"],
    ["30 文字", "あ".repeat(30)],
    ["画面で 30 文字と数える絵文字 15 個", "😀".repeat(15)],
  ])("%sの表示名を受け取る", (_, displayName) => {
    expect(表示名を検査する(displayName)).toEqual(Result.succeed(displayName));
  });

  it("前後の空白を除いて 30 文字に収まれば受け取る", () => {
    expect(表示名を検査する(` ${"あ".repeat(30)} `)).toEqual(
      Result.succeed("あ".repeat(30)),
    );
  });

  it.each([
    ["改行", "太\n郎\r\n", "太郎"],
    ["NUL", "太\u0000郎", "太郎"],
    ["そのほかの制御文字", "\u0007太\u007f郎\u0085", "太郎"],
    ["文字の向きを変える文字", "\u202e太\u2066郎\u2069\u200e\u200f", "太郎"],
    ["除いた後に端に残る空白", "\u202a 太郎 \u202c", "太郎"],
  ])("%sは取り除いて受け取る", (_, displayName, expected) => {
    expect(表示名を検査する(displayName)).toEqual(Result.succeed(expected));
  });

  it("取り除いた後の長さで、30 文字に収まるかを決める", () => {
    expect(表示名を検査する(`${"あ".repeat(30)}\u0000\u202e`)).toEqual(
      Result.succeed("あ".repeat(30)),
    );
  });

  it("絵文字の合成に使う見えない文字は残す", () => {
    expect(表示名を検査する("👨\u200d👩\u200d👧")).toEqual(
      Result.succeed("👨\u200d👩\u200d👧"),
    );
  });

  it.each([
    "\u200b",
    "\u2060",
    "\u3164",
    "\u2800",
    "\u00ad",
    "\u200d",
    "\ufeff",
    "\ufe0f",
    "\u202e",
    "\u0000",
    "\u200b \u3164\n\u2800",
  ])("見える文字の無い表示名 %j は、空と同じように断る", (displayName) => {
    expect(表示名を検査する(displayName)).toEqual(
      Result.fail(new InvalidProfileError({ field: "displayName" })),
    );
  });

  it.each([
    ["空", ""],
    ["空白だけ", " 　\t"],
    ["31 文字", "あ".repeat(31)],
    ["画面で 32 文字と数える絵文字 16 個", "😀".repeat(16)],
  ])("%sの表示名を断る", (_, displayName) => {
    expect(表示名を検査する(displayName)).toEqual(
      Result.fail(new InvalidProfileError({ field: "displayName" })),
    );
  });
});

describe("ユーザー名を検査する", () => {
  it.each([
    ["4 文字", "taro"],
    ["64 文字", "a".repeat(64)],
    ["大文字・数字・記号を含む", "Taro_01-x"],
  ])("%sのユーザー名を受け取る", (_, userName) => {
    expect(ユーザー名を検査する(userName)).toEqual(Result.succeed(userName));
  });

  it.each([
    ["空", ""],
    ["3 文字", "tar"],
    ["65 文字", "a".repeat(65)],
    ["全角", "ｔａｒｏ"],
    ["空白を含む", "taro tanaka"],
    ["使えない記号を含む", "taro.tanaka"],
    ["改行で終わる", "taro\n"],
  ])("%sのユーザー名を断る", (_, userName) => {
    expect(ユーザー名を検査する(userName)).toEqual(
      Result.fail(new InvalidProfileError({ field: "userName" })),
    );
  });
});

describe("プロフィールを検査する", () => {
  it("表示名は空白を除き、ユーザー名と合わせて返す", () => {
    expect(
      プロフィールを検査する({ displayName: " 太郎 ", userName: "taro" }),
    ).toEqual(Result.succeed({ displayName: "太郎", userName: "taro" }));
  });

  it("表示名が規則に合わなければ断る", () => {
    expect(
      プロフィールを検査する({ displayName: " ", userName: "taro" }),
    ).toEqual(Result.fail(new InvalidProfileError({ field: "displayName" })));
  });

  it("ユーザー名が規則に合わなければ断る", () => {
    expect(
      プロフィールを検査する({ displayName: "太郎", userName: "太郎" }),
    ).toEqual(Result.fail(new InvalidProfileError({ field: "userName" })));
  });
});
