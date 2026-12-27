import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "pg";
import {
  BACKEND_DIR,
  DATABASE_NAME,
  DATABASE_URL,
  MAINTENANCE_DATABASE_URL,
} from "./environment";

interface WithClientInput {
  readonly url: string;
  readonly use: (client: Client) => Promise<void>;
}

const withClient = async ({ url, use }: WithClientInput): Promise<void> => {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await use(client);
  } finally {
    await client.end();
  }
};

export const prepareDatabase = async (): Promise<void> => {
  await withClient({
    url: MAINTENANCE_DATABASE_URL,
    use: async (client) => {
      await client.query(
        `DROP DATABASE IF EXISTS ${DATABASE_NAME} WITH (FORCE)`,
      );
      await client.query(`CREATE DATABASE ${DATABASE_NAME}`);
    },
  });

  const migrationsDir = join(BACKEND_DIR, "src/db/migrations");
  const migrations = readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  await withClient({
    url: DATABASE_URL,
    use: async (client) => {
      for (const file of migrations) {
        await client.query(readFileSync(join(migrationsDir, file), "utf8"));
      }
    },
  });
};
