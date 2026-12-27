import { Effect } from "effect";
import { AuthContext } from "#/domain/auth/principal";
import { メンション候補を選ぶ } from "#/domain/mention/candidates";
import { UserDirectory } from "#/domain/user/service";

export const メンション候補を探す = (query: string) =>
  Effect.gen(function* () {
    const directory = yield* UserDirectory;
    const { userId } = yield* AuthContext;
    const users = yield* directory.文字列で探す(query.normalize("NFKC"));

    return メンション候補を選ぶ({ users, query, 自分のID: userId });
  });
