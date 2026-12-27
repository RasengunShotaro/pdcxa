import { DateTime, Effect } from "effect";
import { TooManyMailRequestsError } from "#/domain/errors";
import { メールアドレスをそろえる } from "#/domain/mail/address";
import { MailLedger } from "#/domain/mail/ledger";
import {
  上限で断る要求か,
  送信の要求として数える種類,
  送信の要求の上限,
  送信の要求を数える時間,
} from "#/domain/mail/quota";
import type { 送信の要求の種類 } from "#/domain/mail/sender";

export const メールの要求を受け付ける = ({
  address,
  source,
  kind,
}: {
  readonly address: string;
  readonly source: string;
  readonly kind: 送信の要求の種類;
}) =>
  Effect.gen(function* () {
    const ledger = yield* MailLedger;
    const now = yield* DateTime.nowAsDate;
    const 宛先 = メールアドレスをそろえる(address);

    if (!上限で断る要求か(kind)) {
      yield* ledger.要求を記録する({ address: 宛先, source, kind, now });
      return;
    }

    const 受け付けた = yield* ledger.上限の内なら要求を記録する({
      address: 宛先,
      source,
      kind,
      now,
      since: new Date(now.getTime() - 送信の要求を数える時間),
      数える種類: 送信の要求として数える種類,
      上限: 送信の要求の上限,
    });
    if (!受け付けた) {
      return yield* Effect.fail(new TooManyMailRequestsError({ kind }));
    }
  });
