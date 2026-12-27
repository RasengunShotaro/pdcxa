import { DateTime, Effect } from "effect";
import { MailLedger } from "#/domain/mail/ledger";
import { MailSender, type メール } from "#/domain/mail/sender";
import { 秘密を伏せる } from "#/domain/redaction";

export const メールを送って記録する = (mail: メール) =>
  Effect.gen(function* () {
    const sender = yield* MailSender;
    const ledger = yield* MailLedger;

    yield* sender.送る(mail);

    const now = yield* DateTime.nowAsDate;
    yield* ledger
      .送信済みにする({ address: mail.to, kind: mail.kind, now })
      .pipe(
        Effect.catchTag("DatabaseError", (error) =>
          Effect.logError(
            `送ったメールを台帳に記録できない: ${mail.kind} ${秘密を伏せる(error.message)}`,
          ),
        ),
      );
  });
