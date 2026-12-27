import { Effect, Layer } from "effect";
import { MailSendError } from "#/domain/errors";
import { SignupPage } from "#/domain/invitation/signup-page";

export const 登録画面を用意する = (
  appUrl: string | undefined,
): SignupPage["Service"] => ({
  招待のリンクを作る: (token) =>
    Effect.try({
      try: () => {
        const url = new URL("/signup", appUrl?.trim());
        url.searchParams.set("token", token);
        return url.href;
      },
      catch: () =>
        new MailSendError({ message: "APP_URL が正しく設定されていない" }),
    }),
});

export const SignupPageLive = Layer.sync(SignupPage, () =>
  登録画面を用意する(process.env.APP_URL),
);
