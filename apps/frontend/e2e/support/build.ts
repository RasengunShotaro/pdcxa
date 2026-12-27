import { execFile } from "node:child_process";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import {
  BACKEND_BUNDLE_DIR,
  BACKEND_DIR,
  FRONTEND_BUNDLE_DIR,
  FRONTEND_DIR,
} from "./environment";

interface RunInput {
  readonly cwd: string;
  readonly args: readonly string[];
}

const execute = promisify(execFile);

const run = async ({ cwd, args }: RunInput): Promise<void> => {
  await execute("bunx", args, {
    cwd,
    maxBuffer: 64 * 1024 * 1024,
    env: {
      ...process.env,
      NODE_ENV: "production",
      NEXT_TELEMETRY_DISABLED: "1",
      NEXT_FONT_GOOGLE_MOCKED_RESPONSES: join(__dirname, "google-fonts.json"),
      WRANGLER_SEND_METRICS: "false",
      WRANGLER_HIDE_BANNER: "true",
    },
  });
};

const buildBackend = (): Promise<void> =>
  run({
    cwd: BACKEND_DIR,
    args: [
      "wrangler",
      "deploy",
      "--dry-run",
      "--minify",
      `--outdir=${BACKEND_BUNDLE_DIR}`,
    ],
  });

const buildFrontend = async (): Promise<void> => {
  await run({ cwd: FRONTEND_DIR, args: ["opennextjs-cloudflare", "build"] });
  await run({
    cwd: FRONTEND_DIR,
    args: [
      "wrangler",
      "deploy",
      "--dry-run",
      `--outdir=${FRONTEND_BUNDLE_DIR}`,
    ],
  });
};

export const buildApps = async (): Promise<void> => {
  rmSync(FRONTEND_BUNDLE_DIR, { recursive: true, force: true });
  rmSync(BACKEND_BUNDLE_DIR, { recursive: true, force: true });
  await Promise.all([buildBackend(), buildFrontend()]);
};
