import { eq } from "drizzle-orm";
import { Effect, Layer } from "effect";
import { users } from "#/db/schema";
import { CurrentUserNotFoundError, UserNameTakenError } from "#/domain/errors";
import { UserRepository } from "#/domain/user/repository";
import { toDatabaseError } from "../error-mapping";
import { DbClient } from "./client";
import { 重複した制約の名前 } from "./unique-violation";

const ユーザー名の一意制約 = "users_user_name_lower_idx";

const 取得する列 = {
  id: users.id,
  displayName: users.name,
  imageKey: users.image,
  userName: users.userName,
  email: users.email,
};

const 本人の行を取り出す = <Row>({
  rows,
  userId,
}: {
  readonly rows: readonly Row[];
  readonly userId: string;
}): Effect.Effect<Row, CurrentUserNotFoundError> => {
  const [row] = rows;
  return row === undefined
    ? Effect.fail(new CurrentUserNotFoundError({ userId }))
    : Effect.succeed(row);
};

export const UserRepositoryLive = Layer.effect(
  UserRepository,
  Effect.gen(function* () {
    const db = yield* DbClient;

    return {
      利用者を取得する: (userId) =>
        Effect.tryPromise({
          try: () =>
            db.select(取得する列).from(users).where(eq(users.id, userId)),
          catch: toDatabaseError,
        }).pipe(Effect.flatMap((rows) => 本人の行を取り出す({ rows, userId }))),

      プロフィールを変更する: ({ userId, 変更: { displayName, userName } }) =>
        Effect.tryPromise({
          try: () =>
            db
              .update(users)
              .set({ name: displayName, userName })
              .where(eq(users.id, userId))
              .returning(取得する列),
          catch: (error) =>
            userName !== undefined &&
            重複した制約の名前(error) === ユーザー名の一意制約
              ? new UserNameTakenError({ userName })
              : toDatabaseError(error),
        }).pipe(Effect.flatMap((rows) => 本人の行を取り出す({ rows, userId }))),

      アイコンを差し替える: ({ userId, imageKey }) => {
        const 変更前 = db
          .select({ id: users.id, image: users.image })
          .from(users)
          .where(eq(users.id, userId))
          .for("update")
          .as("before_change");

        return Effect.tryPromise({
          try: () =>
            db
              .update(users)
              .set({ image: imageKey })
              .from(変更前)
              .where(eq(users.id, 変更前.id))
              .returning({ 前のimageKey: 変更前.image }),
          catch: toDatabaseError,
        }).pipe(Effect.flatMap((rows) => 本人の行を取り出す({ rows, userId })));
      },
    };
  }),
);
