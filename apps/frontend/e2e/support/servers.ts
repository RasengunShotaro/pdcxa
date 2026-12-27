import { readdirSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import {
  convertV4MiniflareOptions,
  Miniflare,
  type Request,
  Response,
  type V4ModuleDefinition,
} from "miniflare";
import * as v from "valibot";
import { unstable_readConfig } from "wrangler";
import {
  APP_URL,
  BACKEND_BUNDLE_DIR,
  BACKEND_DIR,
  FRONTEND_BUNDLE_DIR,
  FRONTEND_DIR,
  PORTS,
} from "./environment";
import { type Mail, mailSchema } from "./mail";
import { createNeonRelay } from "./neon-relay";

const MODULE_TYPES = [
  { extension: ".wasm", type: "CompiledWasm" },
  { extension: ".bin", type: "Data" },
  { extension: ".txt", type: "Text" },
  { extension: ".html", type: "Text" },
] as const;

interface ModulesInput {
  readonly dir: string;
  readonly entry: string;
}

const modulesOf = ({ dir, entry }: ModulesInput): V4ModuleDefinition[] => {
  const files = readdirSync(dir, { recursive: true, encoding: "utf8" });
  return [
    { type: "ESModule", path: join(dir, entry) },
    ...files.flatMap((file) => {
      const found = MODULE_TYPES.find(({ extension }) =>
        file.endsWith(extension),
      );
      return found ? [{ type: found.type, path: join(dir, file) }] : [];
    }),
  ];
};

const startMailbox = async (mails: readonly Mail[]) => {
  const server = createServer((_, response) => {
    response.setHeader("content-type", "application/json");
    response.end(JSON.stringify(mails));
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(PORTS.mailbox, "localhost", resolve);
  });
  return server;
};

export type StopServers = () => Promise<void>;

export const startServers = async (): Promise<StopServers> => {
  const mails: Mail[] = [];
  const unexpectedHosts = new Set<string>();
  const neon = createNeonRelay();

  const block = (request: Request): Response => {
    unexpectedHosts.add(new URL(request.url).hostname);
    return new Response("blocked", { status: 599 });
  };

  const answerBackend = async (request: Request): Promise<Response> => {
    const { hostname, pathname } = new URL(request.url);
    if (hostname.endsWith(".fake.example") && pathname === "/sql") {
      return neon.answer(await request.json());
    }
    if (hostname === "api.resend.com" && pathname === "/emails") {
      mails.push(v.parse(mailSchema, await request.json()));
      return Response.json({ id: "fake" });
    }
    return block(request);
  };

  const backend = unstable_readConfig({
    config: join(BACKEND_DIR, "wrangler.jsonc"),
  });
  const frontend = unstable_readConfig({
    config: join(FRONTEND_DIR, "wrangler.jsonc"),
  });

  const mailbox = await startMailbox(mails);
  const miniflare = new Miniflare(
    convertV4MiniflareOptions({
      host: "localhost",
      port: PORTS.app,
      cf: false,
      telemetry: { enabled: false },
      workers: [
        {
          name: "frontend",
          modules: modulesOf({ dir: FRONTEND_BUNDLE_DIR, entry: "worker.js" }),
          modulesRoot: FRONTEND_BUNDLE_DIR,
          compatibilityDate: frontend.compatibility_date,
          compatibilityFlags: frontend.compatibility_flags,
          assets: {
            directory: join(FRONTEND_DIR, ".open-next/assets"),
            binding: "ASSETS",
            routerConfig: { has_user_worker: true },
          },
          r2Buckets: ["R2"],
          serviceBindings: { BACKEND: "backend" },
          outboundService: block,
        },
        {
          name: "backend",
          modules: modulesOf({ dir: BACKEND_BUNDLE_DIR, entry: "index.js" }),
          modulesRoot: BACKEND_BUNDLE_DIR,
          compatibilityDate: backend.compatibility_date,
          compatibilityFlags: backend.compatibility_flags,
          bindings: {
            APP_URL,
            BETTER_AUTH_SECRET: "e2e-only-secret-0123456789-abcdefghijklmnop",
            DATABASE_URL: "postgres://user:password@db.fake.example/e2e",
            RESEND_API_KEY: "e2e-only",
            SUPPORT_NOTIFY_ADDRESS: "staff@example.com",
          },
          r2Buckets: ["R2"],
          ratelimits: {
            AUTH_MAIL_LIMIT: {
              namespace_id: "1",
              simple: { limit: 10, period: 60 },
            },
            MENTION_SEARCH_LIMIT: {
              namespace_id: "2",
              simple: { limit: 60, period: 60 },
            },
          },
          outboundService: answerBackend,
        },
      ],
    }),
  );
  await miniflare.ready;

  return async () => {
    await miniflare.dispose();
    await neon.close();
    mailbox.close();
    if (unexpectedHosts.size > 0) {
      throw new Error(
        `手元の外へ通信しようとした: ${[...unexpectedHosts].join("、")}`,
      );
    }
  };
};
