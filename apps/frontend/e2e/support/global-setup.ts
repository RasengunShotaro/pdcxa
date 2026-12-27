import { buildApps } from "./build";
import { prepareDatabase } from "./prepare-database";
import { type StopServers, startServers } from "./servers";

export default async function globalSetup(): Promise<StopServers> {
  if (process.env.E2E_REUSE_BUILD !== "1") {
    await buildApps();
  }
  await prepareDatabase();
  return startServers();
}
