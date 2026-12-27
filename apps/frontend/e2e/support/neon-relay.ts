import { Response } from "miniflare";
import { DatabaseError, Pool, type PoolClient } from "pg";
import * as v from "valibot";
import { DATABASE_URL } from "./environment";

const querySchema = v.object({
  query: v.string(),
  params: v.optional(v.array(v.unknown()), []),
});

const requestSchema = v.union([
  v.object({ queries: v.array(querySchema) }),
  querySchema,
]);

type Query = v.InferOutput<typeof querySchema>;

interface RunInput {
  readonly client: PoolClient;
  readonly query: Query;
}

const keepText = { getTypeParser: () => (value: unknown) => value };

const run = async ({ client, query }: RunInput) => {
  const { command, rowCount, fields, rows } = await client.query({
    text: query.query,
    values: query.params,
    rowMode: "array",
    types: keepText,
  });
  return {
    command,
    rowCount,
    rows,
    fields: fields.map(({ name, dataTypeID }) => ({ name, dataTypeID })),
  };
};

const failureOf = (error: unknown) =>
  error instanceof DatabaseError
    ? {
        message: error.message,
        code: error.code,
        constraint: error.constraint,
        detail: error.detail,
        severity: error.severity,
        table: error.table,
      }
    : { message: String(error) };

export interface NeonRelay {
  readonly answer: (body: unknown) => Promise<Response>;
  readonly close: () => Promise<void>;
}

export const createNeonRelay = (): NeonRelay => {
  const pool = new Pool({ connectionString: DATABASE_URL, max: 30 });

  return {
    answer: async (body) => {
      const request = v.parse(requestSchema, body);
      const client = await pool.connect();
      try {
        if (!("queries" in request)) {
          return Response.json(await run({ client, query: request }));
        }
        await client.query("begin");
        const results = [];
        for (const query of request.queries) {
          results.push(await run({ client, query }));
        }
        await client.query("commit");
        return Response.json({ results });
      } catch (error) {
        await client.query("rollback");
        return Response.json(failureOf(error), { status: 400 });
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
};
