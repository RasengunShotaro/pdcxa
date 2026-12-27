import { Effect } from "effect";
import { TooManySearchesError } from "#/domain/errors";
import { MentionSearchLimiter } from "#/domain/mention/search-limiter";
import { 回数の内か } from "./rate-limit";

export const メンション候補の検索回数を制限する = (rateLimit: RateLimit) =>
  MentionSearchLimiter.of({
    候補の検索を1回分使う: (userId) =>
      回数の内か(() => rateLimit.limit({ key: userId })).pipe(
        Effect.flatMap((内か) =>
          内か
            ? Effect.void
            : Effect.fail(new TooManySearchesError({ userId })),
        ),
      ),
  });
