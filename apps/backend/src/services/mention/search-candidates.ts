import { Effect } from "effect";
import { AuthContext } from "#/domain/auth/principal";
import { メンション候補を選ぶ } from "#/domain/mention/candidates";
import { MentionSearchLimiter } from "#/domain/mention/search-limiter";
import { UserDirectory } from "#/domain/user/service";

const ASCII以外を含むか = (text: string): boolean => /[^\p{ASCII}]/u.test(text);

// Clerk の query は姓だけ・名だけには一致するが、つなげた「田中太郎」には一致しない（2026-12 に開発環境で確認）
export const メンション候補を探す = (query: string) =>
  Effect.gen(function* () {
    const directory = yield* UserDirectory;
    const limiter = yield* MentionSearchLimiter;
    const { userId } = yield* AuthContext;
    yield* limiter.候補の検索を1回分使う(userId);
    const 検索語 = query.normalize("NFKC");

    const users = yield* directory.文字列で探す(検索語);
    const candidates = メンション候補を選ぶ({ users, query, 自分のID: userId });
    const [先頭の文字 = ""] = 検索語;
    if (
      candidates.length > 0 ||
      先頭の文字 === 検索語 ||
      !ASCII以外を含むか(検索語)
    ) {
      return candidates;
    }

    const 先頭の文字に当たる人 = yield* directory.文字列で探す(先頭の文字);
    return メンション候補を選ぶ({
      users: 先頭の文字に当たる人,
      query,
      自分のID: userId,
    });
  });
