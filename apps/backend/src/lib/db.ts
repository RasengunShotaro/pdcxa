import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type { RunnableQuery } from "drizzle-orm/runnable-query";
import * as schema from "../db/schema";
import { 同じ鍵の処理の終わりを待つ } from "./advisory-lock";

type QueryClient = PgDatabase<PgQueryResultHKT, typeof schema>;

export type DbClient = QueryClient & {
  readonly 鍵ごとに順番に行う: <T>(params: {
    readonly 鍵: string;
    readonly 作る: (db: QueryClient) => RunnableQuery<T, "pg"> & PromiseLike<T>;
  }) => Promise<T>;
};

const neonDb = drizzle(neon(process.env.DATABASE_URL || ""), { schema });

export const db: DbClient = Object.assign(neonDb, {
  鍵ごとに順番に行う: async <T>({
    鍵,
    作る,
  }: {
    鍵: string;
    作る: (db: QueryClient) => RunnableQuery<T, "pg">;
  }): Promise<T> => {
    // 1 つの文にまとめると、鍵を待つ前の状態で数えてしまい、待った意味が無くなる
    const [, result] = await neonDb.batch([
      neonDb.execute(同じ鍵の処理の終わりを待つ(鍵)),
      作る(neonDb),
    ]);
    return result;
  },
});
