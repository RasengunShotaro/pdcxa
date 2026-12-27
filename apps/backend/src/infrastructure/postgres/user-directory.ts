import {
  asc,
  eq,
  inArray,
  isNull,
  like,
  or,
  type SQL,
  type SQLWrapper,
  sql,
} from "drizzle-orm";
import { Effect, Layer } from "effect";
import { users } from "#/db/schema";
import { UserNotFoundError } from "#/domain/errors";
import { アイコンのURLを作る } from "#/domain/user/avatar-url";
import { type UserDetail, UserDirectory } from "#/domain/user/service";
import { toDatabaseError } from "../error-mapping";
import { DbClient } from "./client";

const 探す人数の上限 = 100;

// PostgreSQL の \s は JavaScript の \s と範囲が違うので、NFKC の後に残る空白を並べる
const 名前の区切り = "[\\t\\n\\v\\f\\r \\u1680\\u2028\\u2029\\uFEFF]+";

const 取得する列 = {
  id: users.id,
  name: users.name,
  image: users.image,
  userName: users.userName,
  badges: users.badges,
};

type 利用者の行 = Pick<
  typeof users.$inferSelect,
  "id" | "name" | "image" | "userName" | "badges"
>;

const toUserDetail = (row: 利用者の行): UserDetail => ({
  id: row.id,
  displayName: row.name,
  imageUrl: アイコンのURLを作る(row.image),
  userName: row.userName,
  badges: row.badges,
});

const 小文字のユーザー名 = sql<string>`lower(${users.userName})`;

const 表記の違いをそろえる = (value: SQLWrapper): SQL<string> =>
  sql<string>`lower(normalize(${value}, NFKC))`;

const そろえたユーザー名 = 表記の違いをそろえる(users.userName);
const そろえた表示名 = 表記の違いをそろえる(users.name);
const 正順の名前 = sql<string>`regexp_replace(${そろえた表示名}, ${名前の区切り}, '', 'g')`;
const 逆順の名前 = sql<string>`(select string_agg(parts.part, '' order by parts.ord desc) from regexp_split_to_table(${そろえた表示名}, ${名前の区切り}) with ordinality as parts(part, ord))`;

const LIKEの特殊文字を打ち消す = (text: string): string =>
  text.replace(/[\\%_]/g, "\\$&");

const 検索の条件を作る = (query: string) => {
  const 検索語 = LIKEの特殊文字を打ち消す(query.normalize("NFKC"));
  const 前方一致 = 表記の違いをそろえる(sql`${`${検索語}%`}::text`);
  const 部分一致 = 表記の違いをそろえる(sql`${`%${検索語}%`}::text`);

  return {
    当たるか: or(
      like(そろえたユーザー名, 部分一致),
      like(正順の名前, 部分一致),
      like(逆順の名前, 部分一致),
    ),
    一致の強さ: sql`case
      when ${like(そろえたユーザー名, 前方一致)} then 0
      when ${like(正順の名前, 前方一致)} or ${like(逆順の名前, 前方一致)} then 1
      else 2
    end`,
  };
};

export const UserDirectoryLive = Layer.effect(
  UserDirectory,
  Effect.gen(function* () {
    const db = yield* DbClient;

    const 条件に合う人を取得する = (condition: SQL) =>
      Effect.tryPromise({
        try: () =>
          db
            .select(取得する列)
            .from(users)
            .where(condition)
            .orderBy(asc(users.id)),
        catch: toDatabaseError,
      }).pipe(Effect.map((rows) => rows.map(toUserDetail)));

    return {
      ユーザー名で取得する: (userName) =>
        条件に合う人を取得する(
          eq(小文字のユーザー名, userName.toLowerCase()),
        ).pipe(
          Effect.flatMap(([found]) =>
            found
              ? Effect.succeed(found)
              : Effect.fail(new UserNotFoundError({ userName })),
          ),
        ),

      ユーザー名一覧で取得する: (userNames) =>
        userNames.length === 0
          ? Effect.succeed([])
          : 条件に合う人を取得する(
              inArray(
                小文字のユーザー名,
                userNames.map((userName) => userName.toLowerCase()),
              ),
            ),

      ユーザーID一覧で取得する: (userIds) =>
        userIds.length === 0
          ? Effect.succeed([])
          : 条件に合う人を取得する(inArray(users.id, [...userIds])),

      文字列で探す: (query) => {
        const { 当たるか, 一致の強さ } = 検索の条件を作る(query);
        return Effect.tryPromise({
          try: () =>
            db
              .select(取得する列)
              .from(users)
              .where(当たるか)
              .orderBy(isNull(users.userName), 一致の強さ, asc(users.id))
              .limit(探す人数の上限),
          catch: toDatabaseError,
        }).pipe(Effect.map((rows) => rows.map(toUserDetail)));
      },
    };
  }),
);
