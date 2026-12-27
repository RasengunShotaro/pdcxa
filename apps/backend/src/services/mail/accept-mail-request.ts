import { DateTime, Effect } from "effect";
import { TooManyMailRequestsError } from "#/domain/errors";
import { メールアドレスをそろえる } from "#/domain/mail/address";
import { MailLedger } from "#/domain/mail/ledger";
import {
  上限で断る要求か,
  送信の要求として数える種類,
  送信の要求を受けてよいか,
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

    if (上限で断る要求か(kind)) {
      const counts = yield* ledger.要求を数える({
        address: 宛先,
        source,
        since: new Date(now.getTime() - 送信の要求を数える時間),
        kinds: 送信の要求として数える種類,
      });
      if (!送信の要求を受けてよいか(counts)) {
        return yield* Effect.fail(new TooManyMailRequestsError({ kind }));
      }
    }

    yield* ledger.要求を記録する({ address: 宛先, source, kind, now });
  });
