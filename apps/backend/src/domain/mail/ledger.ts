import { Context, type Effect } from "effect";
import type { DatabaseError } from "../errors";
import type { 要求の上限 } from "./quota";
import type { メールの種類 } from "./sender";

export class MailLedger extends Context.Service<
  MailLedger,
  {
    readonly 上限の内なら要求を記録する: (params: {
      readonly address: string;
      readonly source: string;
      readonly kind: メールの種類;
      readonly now: Date;
      readonly since: Date;
      readonly 数える種類: readonly メールの種類[];
      readonly 上限: 要求の上限;
    }) => Effect.Effect<boolean, DatabaseError>;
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
