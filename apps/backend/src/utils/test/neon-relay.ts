import { neonConfig } from "@neondatabase/serverless";
import { Pool, type PoolClient, type QueryArrayResult } from "pg";
import { z } from "zod";
import { テスト用データベースURL } from "./database-url";

const 問い合わせ = z.object({
  query: z.string(),
  params: z.array(z.unknown()),
});

const 要求の本文 = z.union([
  z.object({ queries: z.array(問い合わせ) }),
  問い合わせ,
]);

const 応答の形 = ({ command, rowCount, fields, rows }: QueryArrayResult) => ({
  command,
  rowCount,
  fields: fields.map(({ name, dataTypeID }) => ({ name, dataTypeID })),
  rows,
});

const 実行する = async ({
  client,
  query,
  params,
}: { client: PoolClient } & z.infer<typeof 問い合わせ>) =>
  応答の形(
    await client.query({
      text: query,
      values: params,
      rowMode: "array",
      types: { getTypeParser: () => (value: string) => value },
    }),
  );

const まとめて実行する = async ({
  client,
  queries,
}: {
  client: PoolClient;
  queries: readonly z.infer<typeof 問い合わせ>[];
}) => {
  await client.query("begin");
  try {
    const results: ReturnType<typeof 応答の形>[] = [];
    for (const { query, params } of queries) {
      results.push(await 実行する({ client, query, params }));
    }
    await client.query("commit");
    return { results };
  } catch (error) {
    await client.query("rollback");
    throw error;
  }
};

// Neon の HTTP の口（/sql）は手元に無いので、同じ形の要求と応答で、テスト用の Postgres につなぐ
export const Neonへの要求をテストDBへ向ける = ({
  同時につなぐ数,
}: {
  同時につなぐ数: number;
}): { 元に戻す: () => Promise<void> } => {
  const 元の送り方 = neonConfig.fetchFunction;
  const pool = new Pool({
    connectionString: テスト用データベースURL(),
    max: 同時につなぐ数,
  });

  neonConfig.fetchFunction = async (_: unknown, init: { body: string }) => {
    const body = 要求の本文.parse(JSON.parse(init.body));
    const client = await pool.connect();
    try {
      return Response.json(
        "queries" in body
          ? await まとめて実行する({ client, queries: body.queries })
          : await 実行する({ client, ...body }),
      );
    } catch (error) {
      return Response.json(
        { message: error instanceof Error ? error.message : String(error) },
        { status: 400 },
      );
    } finally {
      client.release();
    }
  };

  return {
    元に戻す: async () => {
      neonConfig.fetchFunction = 元の送り方;
      await pool.end();
    },
  };
};
