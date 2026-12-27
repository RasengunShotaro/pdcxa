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
