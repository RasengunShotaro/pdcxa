import { Context, type Effect } from "effect";
import type { DatabaseError } from "../errors";

export type 登録者 = {
  readonly 名前: string;
  readonly 登録アドレス: string;
};

export class SupportRegistrantDirectory extends Context.Service<
  SupportRegistrantDirectory,
  {
    readonly 登録者を探す: (
      address: string,
    ) => Effect.Effect<登録者 | null, DatabaseError>;
  }
>()("SupportRegistrantDirectory") {}
