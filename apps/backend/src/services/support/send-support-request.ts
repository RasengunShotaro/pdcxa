import { DateTime, Effect } from "effect";
import { メールアドレスをそろえる } from "#/domain/mail/address";
import { MailLedger } from "#/domain/mail/ledger";
import { 今日の始まり } from "#/domain/mail/quota";
import { MailSender } from "#/domain/mail/sender";
import { SupportNotifyAddress } from "#/domain/support/notify-address";
import { SupportRegistrantDirectory } from "#/domain/support/registrant";
import { 窓口の通知を送ってよいか } from "#/domain/support/request";

const 種類 = "support-request";

export const お問い合わせを運営に知らせる = ({
  address,
  source,
  お問い合わせ内容,
}: {
  readonly address: string;
  readonly source: string;
  readonly お問い合わせ内容: string;
}) =>
  Effect.gen(function* () {
    const ledger = yield* MailLedger;
    const directory = yield* SupportRegistrantDirectory;
    const sender = yield* MailSender;
    const notifyAddress = yield* SupportNotifyAddress;

    const now = yield* DateTime.nowAsDate;
    const since = 今日の始まり(now);
    const 問い合わせた人 = メールアドレスをそろえる(address);

    const { 要求, 送信 } = yield* Effect.all(
      {
        要求: ledger.要求を数える({
          address: 問い合わせた人,
          source,
          since,
          kinds: [種類],
        }),
        送信: ledger.送った数を数える({ since }),
      },
      { concurrency: 2 },
    );
    const counts = {
      同じ宛先: 要求.同じ宛先,
      今日の窓口: 送信.窓口,
      今日送った数: 送信.全体,
    };
    if (!窓口の通知を送ってよいか(counts)) {
      yield* Effect.logWarning(
        `窓口の通知を上限で止めた: 同じ宛先 ${counts.同じ宛先}、今日の窓口 ${counts.今日の窓口}、今日送った数 ${counts.今日送った数}`,
      );
      return;
    }

    yield* ledger.要求を記録する({
      address: 問い合わせた人,
      source,
      kind: 種類,
      now,
    });

    const 登録者 = yield* directory.登録者を探す(問い合わせた人);
    if (!登録者) {
      return;
    }

    yield* sender.送る({
      kind: 種類,
      to: yield* notifyAddress.通知先,
      名前: 登録者.名前,
      登録アドレス: 登録者.登録アドレス,
      お問い合わせ内容,
    });
    yield* ledger.送信済みにする({
      address: 問い合わせた人,
      kind: 種類,
      now: yield* DateTime.nowAsDate,
    });
  });
