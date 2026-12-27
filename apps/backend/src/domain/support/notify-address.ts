import { Context, type Effect } from "effect";
import type { MailSendError } from "../errors";

export class SupportNotifyAddress extends Context.Service<
  SupportNotifyAddress,
  {
    readonly 通知先: Effect.Effect<string, MailSendError>;
  }
>()("SupportNotifyAddress") {}
