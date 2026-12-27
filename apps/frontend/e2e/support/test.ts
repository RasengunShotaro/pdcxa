import { randomInt } from "node:crypto";
import { Pool } from "pg";
import { test as base, type Page } from "playwright/test";
import { DATABASE_URL } from "./environment";
import { createRecords, type Records } from "./records";

interface TestFixtures {
  readonly openDevice: () => Promise<Page>;
}

interface WorkerFixtures {
  readonly records: Records;
}

const randomAddress = (): string =>
  `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;

const addAuthenticator = async (page: Page): Promise<void> => {
  const session = await page.context().newCDPSession(page);
  await session.send("WebAuthn.enable");
  await session.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
};

export const test = base.extend<TestFixtures, WorkerFixtures>({
  openDevice: async ({ browser }, use) => {
    const pages: Page[] = [];
    await use(async () => {
      const context = await browser.newContext({
        extraHTTPHeaders: { "cf-connecting-ip": randomAddress() },
      });
      const page = await context.newPage();
      pages.push(page);
      await addAuthenticator(page);
      return page;
    });
    await Promise.all(pages.map((page) => page.context().close()));
  },
  records: [
    // biome-ignore lint/correctness/noEmptyPattern: Playwright は第 1 引数が分割代入でないと受け付けない
    async ({}, use) => {
      const pool = new Pool({ connectionString: DATABASE_URL, max: 2 });
      await use(createRecords(pool));
      await pool.end();
    },
    { scope: "worker" },
  ],
});

export { expect } from "playwright/test";
