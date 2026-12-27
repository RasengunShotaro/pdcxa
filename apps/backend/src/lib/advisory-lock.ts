import { type SQL, sql } from "drizzle-orm";

export const 同じ鍵の処理の終わりを待つ = (鍵: string): SQL =>
  sql`select pg_advisory_xact_lock(hashtextextended(${鍵}, 0))`;
