import { Context, type Effect } from "effect";
import type { DatabaseError } from "../errors";
import type { メールの種類 } from "./sender";

export class MailLedger extends Context.Service<
  MailLedger,
  {
    readonly 要求を数える: (params: {
      readonly address: string;
      readonly source: string;
      readonly since: Date;
      readonly kinds: readonly メールの種類[];
    }) => Effect.Effect<
      { readonly 同じ組: number; readonly 同じ宛先: number },
      DatabaseError
    >;
    readonly 要求を記録する: (params: {
      readonly address: string;
      readonly source: string;
      readonly kind: メールの種類;
      readonly now: Date;
    }) => Effect.Effect<void, DatabaseError>;
    readonly 送信済みにする: (params: {
      readonly address: string;
      readonly kind: メールの種類;
      readonly now: Date;
    }) => Effect.Effect<void, DatabaseError>;
    readonly 送った数を数える: (params: {
      readonly since: Date;
    }) => Effect.Effect<
      { readonly 全体: number; readonly 窓口: number },
      DatabaseError
    >;
  }
>()("MailLedger") {}
