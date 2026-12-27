import { Data, Effect } from "effect";
import { TooManySearchesError } from "#/domain/errors";
import { MentionSearchLimiter } from "#/domain/mention/search-limiter";

class RateLimitUnavailableError extends Data.TaggedError(
  "RateLimitUnavailableError",
)<{
  message: string;
}> {}

export const メンション候補の検索回数を制限する = (rateLimit: RateLimit) =>
  MentionSearchLimiter.of({
    候補の検索を1回分使う: (userId) =>
      Effect.tryPromise({
        try: () => rateLimit.limit({ key: userId }),
        catch: (error) =>
          new RateLimitUnavailableError({
            message: `回数制限を確認できない: ${error instanceof Error ? error.message : String(error)}`,
          }),
      }).pipe(
        Effect.catchTag("RateLimitUnavailableError", (error) =>
          Effect.logError(error.message).pipe(Effect.as({ success: true })),
        ),
        Effect.flatMap(({ success }) =>
          success
            ? Effect.void
            : Effect.fail(new TooManySearchesError({ userId })),
        ),
      ),
  });
