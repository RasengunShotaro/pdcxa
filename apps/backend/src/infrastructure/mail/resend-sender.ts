import { Effect, Layer } from "effect";
import { MailSendError } from "#/domain/errors";
import { MailSender } from "#/domain/mail/sender";
import { メールの文面を作る } from "./templates";

const 送信先 = "https://api.resend.com/emails";
const 差出人 = "PDCXA <support@pdcxa.com>";

const 応答からエラーの種類を取り出す = (body: unknown): string | null =>
  typeof body === "object" &&
  body !== null &&
  "name" in body &&
  typeof body.name === "string" &&
  /^[a-z_]{1,64}$/.test(body.name)
    ? body.name
    : null;

const 断られた理由を読み取る = (response: Response) =>
  Effect.tryPromise({
    try: (): Promise<unknown> => response.json(),
    catch: () => new MailSendError({ message: "応答を読み取れない" }),
  }).pipe(
    Effect.map(応答からエラーの種類を取り出す),
    Effect.catchTag("MailSendError", () => Effect.succeed(null)),
    Effect.flatMap((種類) =>
      Effect.fail(
        new MailSendError({
          message: `メールの送信を断られた: ${[response.status, 種類].filter((part) => part !== null).join(" ")}`,
        }),
      ),
    ),
  );

export const Resendで送る = ({
  apiKey,
  fetch,
}: {
  readonly apiKey: string | undefined;
  readonly fetch: (url: string, init: RequestInit) => Promise<Response>;
}): MailSender["Service"] => ({
  送る: (mail) =>
    Effect.suspend(() => {
      if (!apiKey?.trim()) {
        return Effect.fail(
          new MailSendError({ message: "RESEND_API_KEY が設定されていない" }),
        );
      }
      const body = JSON.stringify({
        from: 差出人,
        to: mail.to,
        ...メールの文面を作る(mail),
      });
      return Effect.tryPromise({
        try: (signal) =>
          fetch(送信先, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
              // 無いと Resend が 403 で拒否し、Workers の fetch は自動で付けない
              "User-Agent": "mail-sender/1.0",
            },
            body,
            signal,
          }),
        catch: () =>
          new MailSendError({ message: "メールの送信先と通信できない" }),
      }).pipe(
        Effect.flatMap((response) =>
          response.ok ? Effect.void : 断られた理由を読み取る(response),
        ),
        Effect.timeoutOrElse({
          duration: "10 seconds",
          orElse: () =>
            Effect.fail(
              new MailSendError({
                message: "メールの送信が時間内に終わらない",
              }),
            ),
        }),
      );
    }),
});

export const MailSenderLive = Layer.sync(MailSender, () =>
  Resendで送る({
    apiKey: process.env.RESEND_API_KEY,
    fetch: (url, init) => fetch(url, init),
  }),
);
