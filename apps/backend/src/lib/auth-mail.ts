import { Effect } from "effect";
import type { MailLedger } from "#/domain/mail/ledger";
import type { MailSender } from "#/domain/mail/sender";
import type { 認証の依存 } from "#/infrastructure/auth/create-auth";
import { メールの要求を受け付ける } from "#/services/mail/accept-mail-request";
import { メールを送って記録する } from "#/services/mail/send-mail";

type 実行する = <A, E>(
  effect: Effect.Effect<A, E, MailSender | MailLedger>,
) => Promise<A>;

type 受け付けた結果 = Awaited<ReturnType<認証の依存["要求を受け付ける"]>>;

const 受け付けた: 受け付けた結果 = "ok";
const 多すぎる: 受け付けた結果 = "too-many";

export const 認証のメールをつなぐ = (
  実行する: 実行する,
): Pick<認証の依存, "メールを送る" | "要求を受け付ける"> => ({
  メールを送る: (mail) => 実行する(メールを送って記録する(mail)),
  要求を受け付ける: (request) =>
    実行する(
      メールの要求を受け付ける(request).pipe(
        Effect.as(受け付けた),
        Effect.catchTag("TooManyMailRequestsError", () =>
          Effect.succeed(多すぎる),
        ),
      ),
    ),
});
