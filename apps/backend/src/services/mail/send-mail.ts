import { DateTime, Effect } from "effect";
import { MailLedger } from "#/domain/mail/ledger";
import {
  MailSender,
  type メール,
  type メールの種類,
} from "#/domain/mail/sender";
import { 秘密を伏せる } from "#/domain/redaction";

export const 送ったメールを記録する = ({
  address,
  kind,
}: {
  readonly address: string;
  readonly kind: メールの種類;
}) =>
  Effect.gen(function* () {
    const ledger = yield* MailLedger;
    const now = yield* DateTime.nowAsDate;
    yield* ledger
      .送信済みにする({ address, kind, now })
      .pipe(
        Effect.catchTag("DatabaseError", (error) =>
          Effect.logError(
            `送ったメールを台帳に記録できない: ${kind} ${秘密を伏せる(error.message)}`,
          ),
        ),
      );
  });

export const メールを送って記録する = (mail: メール) =>
  Effect.gen(function* () {
    const sender = yield* MailSender;
    yield* sender.送る(mail);
    yield* 送ったメールを記録する({ address: mail.to, kind: mail.kind });
  });
