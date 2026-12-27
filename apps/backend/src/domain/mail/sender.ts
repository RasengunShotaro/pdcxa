import { Context, type Effect } from "effect";
import type { MailSendError } from "../errors";

export type メールの種類 =
  | "invitation"
  | "sign-in"
  | "change-email"
  | "email-changed"
  | "support-request";

export type 送信の要求の種類 = Exclude<メールの種類, "support-request">;

export type メール =
  | {
      readonly kind: "invitation";
      readonly to: string;
      readonly 招待した人の名前: string;
      readonly url: string;
    }
  | { readonly kind: "sign-in"; readonly to: string; readonly code: string }
  | {
      readonly kind: "change-email";
      readonly to: string;
      readonly code: string;
    }
  | { readonly kind: "email-changed"; readonly to: string }
  | {
      readonly kind: "support-request";
      readonly to: string;
      readonly 名前: string;
      readonly 登録アドレス: string;
      readonly お問い合わせ内容: string;
    };

export class MailSender extends Context.Service<
  MailSender,
  {
    readonly 送る: (mail: メール) => Effect.Effect<void, MailSendError>;
  }
>()("MailSender") {}
