import { join } from "node:path";

const APP_PORT = 3217;
const MAILBOX_PORT = 3218;

export const PORTS = { app: APP_PORT, mailbox: MAILBOX_PORT } as const;
export const APP_URL = `http://localhost:${APP_PORT}`;
export const MAILBOX_URL = `http://localhost:${MAILBOX_PORT}`;

export const DATABASE_NAME = "e2e_test";
export const MAINTENANCE_DATABASE_URL =
  "postgres://test:test@localhost:5432/postgres";
export const DATABASE_URL = `postgres://test:test@localhost:5432/${DATABASE_NAME}`;

export const FRONTEND_DIR = join(__dirname, "../..");
export const BACKEND_DIR = join(FRONTEND_DIR, "../backend");
export const FRONTEND_BUNDLE_DIR = join(FRONTEND_DIR, ".wrangler/e2e/frontend");
export const BACKEND_BUNDLE_DIR = join(FRONTEND_DIR, ".wrangler/e2e/backend");
