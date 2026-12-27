import { Effect, Result } from "effect";
import { describe, expect, it } from "vitest";
import { MailSendError } from "#/domain/errors";
import { 登録画面を用意する } from "./signup-page";

const リンクの結果 = (appUrl: string | undefined) =>
  Effect.runPromise(
    Effect.result(登録画面を用意する(appUrl).招待のリンクを作る("abc_-123")),
  );

describe("登録画面を用意する", () => {
  it.each(["https://app.example.com", " https://app.example.com/ "])(
    "画面の URL が %j なら、登録画面にトークンを付けたリンクを作る",
    async (appUrl) => {
      expect(await リンクの結果(appUrl)).toEqual(
        Result.succeed("https://app.example.com/signup?token=abc_-123"),
      );
    },
  );

  it.each([undefined, "", "app.example.com"])(
    "画面の URL が %j なら、直す設定の名前を添えて失敗する",
    async (appUrl) => {
      expect(await リンクの結果(appUrl)).toEqual(
        Result.fail(
          new MailSendError({ message: "APP_URL が正しく設定されていない" }),
        ),
      );
    },
  );
});
