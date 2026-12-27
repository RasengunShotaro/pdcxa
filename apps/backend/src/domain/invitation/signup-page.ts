import { Context, type Effect } from "effect";
import type { MailSendError } from "../errors";

export class SignupPage extends Context.Service<
  SignupPage,
  {
    readonly 招待のリンクを作る: (
      token: string,
    ) => Effect.Effect<string, MailSendError>;
  }
>()("SignupPage") {}
