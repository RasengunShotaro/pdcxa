import { DateTime, Effect } from "effect";
import { メールアドレスをそろえる } from "#/domain/mail/address";
import { MailLedger } from "#/domain/mail/ledger";
import { 今日の始まり } from "#/domain/mail/quota";
import { MailSender } from "#/domain/mail/sender";
import { SupportNotifyAddress } from "#/domain/support/notify-address";
import { SupportRegistrantDirectory } from "#/domain/support/registrant";
import {
  窓口の要求の1日の上限,
  窓口の通知を送ってよいか,
} from "#/domain/support/request";
import { 送ったメールを記録する } from "#/services/mail/send-mail";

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

    const { 窓口, 全体 } = yield* ledger.送った数を数える({ since });
    if (!窓口の通知を送ってよいか({ 今日の窓口: 窓口, 今日送った数: 全体 })) {
      yield* Effect.logWarning(
        `窓口の通知を 1 日の上限で止めた: 今日の窓口 ${窓口}、今日送った数 ${全体}`,
      );
      return;
    }

    const 受け付けた = yield* ledger.上限の内なら要求を記録する({
      address: 問い合わせた人,
      source,
      kind: 種類,
      now,
      since,
      数える種類: [種類],
      上限: 窓口の要求の1日の上限,
    });
    if (!受け付けた) {
      yield* Effect.logWarning("窓口の通知を同じ宛先の上限で止めた");
      return;
    }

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
    yield* 送ったメールを記録する({ address: 問い合わせた人, kind: 種類 });
  });
