import { randomBytes } from "node:crypto";
import { DateTime, Effect } from "effect";
import { AuthContext } from "#/domain/auth/principal";
import { MailQuotaExceededError } from "#/domain/errors";
import { 招待の期限を決める } from "#/domain/invitation/invitation";
import { InvitationRepository } from "#/domain/invitation/repository";
import { SignupPage } from "#/domain/invitation/signup-page";
import { メールアドレスをそろえる } from "#/domain/mail/address";
import { MailLedger } from "#/domain/mail/ledger";
import { 今日の始まり, 招待を送ってよいか } from "#/domain/mail/quota";
import { メールの要求を受け付ける } from "#/services/mail/accept-mail-request";
import { メールを送って記録する } from "#/services/mail/send-mail";

const トークンのバイト数 = 32;

export const 招待を作成する = ({
  emailAddress,
  source,
}: {
  readonly emailAddress: string;
  readonly source: string;
}) =>
  Effect.gen(function* () {
    const { userId } = yield* AuthContext;
    const ledger = yield* MailLedger;
    const repo = yield* InvitationRepository;
    const signupPage = yield* SignupPage;

    const now = yield* DateTime.nowAsDate;
    const email = メールアドレスをそろえる(emailAddress);
    const token = randomBytes(トークンのバイト数).toString("base64url");
    const url = yield* signupPage.招待のリンクを作る(token);

    // 登録の有無を確かめる前に数える。後にすると、断るかどうかで登録の有無が分かる
    const { 全体 } = yield* ledger.送った数を数える({
      since: 今日の始まり(now),
    });
    if (!招待を送ってよいか({ 今日送った数: 全体 })) {
      return yield* Effect.fail(new MailQuotaExceededError());
    }
    yield* メールの要求を受け付ける({
      address: email,
      source,
      kind: "invitation",
    });

    if (yield* repo.登録済みのアドレスか(email)) {
      return;
    }

    yield* repo.前の招待を無効にして保存する({
      email,
      token,
      invitedBy: userId,
      expiresAt: 招待の期限を決める(now),
      now,
    });
    yield* メールを送って記録する({ kind: "invitation", to: email, url });
  });
