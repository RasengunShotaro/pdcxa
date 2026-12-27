import { Data, Effect } from "effect";
import { 秘密を伏せる } from "#/domain/redaction";

class RateLimitUnavailableError extends Data.TaggedError(
  "RateLimitUnavailableError",
)<{
  message: string;
}> {}

export const 回数の内か = (
  一回分使う: () => Promise<{ success: boolean }>,
): Effect.Effect<boolean> =>
  Effect.tryPromise({
    try: 一回分使う,
    catch: (error) =>
      new RateLimitUnavailableError({
        message: `回数制限を確認できない: ${秘密を伏せる(error instanceof Error ? error.message : String(error))}`,
      }),
  }).pipe(
    Effect.map(({ success }) => success),
    Effect.catchTag("RateLimitUnavailableError", (error) =>
      Effect.logError(error.message).pipe(Effect.as(true)),
    ),
  );
