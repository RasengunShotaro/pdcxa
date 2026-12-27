import { Effect } from "effect";
import { AuthContext } from "#/domain/auth/principal";
import { メンション候補を選ぶ } from "#/domain/mention/candidates";
import { MentionSearchLimiter } from "#/domain/mention/search-limiter";
import { UserDirectory } from "#/domain/user/service";

export const メンション候補を探す = (query: string) =>
  Effect.gen(function* () {
    const directory = yield* UserDirectory;
    const limiter = yield* MentionSearchLimiter;
    const { userId } = yield* AuthContext;
    yield* limiter.候補の検索を1回分使う(userId);

    const users = yield* directory.文字列で探す(query.normalize("NFKC"));
    return メンション候補を選ぶ({ users, query, 自分のID: userId });
  });
