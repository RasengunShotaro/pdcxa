import { Context, type Effect } from "effect";
import type { TooManySearchesError } from "../errors";

export class MentionSearchLimiter extends Context.Service<
  MentionSearchLimiter,
  {
    readonly 候補の検索を1回分使う: (
      userId: string,
    ) => Effect.Effect<void, TooManySearchesError>;
  }
>()("MentionSearchLimiter") {}
