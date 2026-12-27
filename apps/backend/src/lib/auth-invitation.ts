import { DateTime, Effect } from "effect";
import { InvitationRepository } from "#/domain/invitation/repository";
import type { 認証の依存 } from "#/infrastructure/auth/create-auth";

type 実行する = <A, E>(
  effect: Effect.Effect<A, E, InvitationRepository>,
) => Promise<A>;

export const 認証の招待をつなぐ = (
  実行する: 実行する,
): Pick<認証の依存, "招待を探す" | "招待を使用済みにする"> => ({
  招待を探す: (token) =>
    実行する(
      InvitationRepository.pipe(
        Effect.flatMap((repo) => repo.トークンで招待を探す(token)),
      ),
    ),
  招待を使用済みにする: ({ id, email }) =>
    実行する(
      Effect.gen(function* () {
        const repo = yield* InvitationRepository;
        const now = yield* DateTime.nowAsDate;
        yield* repo
          .招待を使用済みにする({ id, email, now })
          .pipe(Effect.retry({ times: 1 }));
      }),
    ),
});
