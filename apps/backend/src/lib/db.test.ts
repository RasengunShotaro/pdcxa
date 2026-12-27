import { Effect } from "effect";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import { mailRequests } from "#/db/schema";
import { メール台帳を作る } from "#/infrastructure/postgres/mail-ledger";
import { Neonへの要求をテストDBへ向ける } from "#/utils/test/neon-relay";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
} from "#/utils/test/setup-db";
import { type DbClient, db } from "./db";

describe("本番の DB のつなぎ方", () => {
  const ctx: { db?: DbClient; 元に戻す?: () => Promise<void> } = {};

  const テストDB = () => {
    if (!ctx.db) {
      throw new Error("テストDBが起動していない");
    }
    return ctx.db;
  };

  beforeAll(async () => {
    ctx.db = await テストDBを起動する();
  });

  beforeEach(async () => {
    await テストDBをリセットする(テストDB());
    ctx.元に戻す = Neonへの要求をテストDBへ向ける({
      同時につなぐ数: 30,
    }).元に戻す;
  });

  afterEach(async () => {
    await ctx.元に戻す?.();
  });

  afterAll(async () => {
    await テストDBを削除する();
  });

  it("同じ宛先への要求が同時に 30 件届いても、上限の 5 件だけを受け付ける", async () => {
    const 台帳 = メール台帳を作る({ db, secret: "test-secret" });

    const 結果 = await Promise.all(
      Array.from({ length: 30 }, () =>
        Effect.runPromise(
          台帳.上限の内なら要求を記録する({
            address: "taro@example.com",
            source: "203.0.113.1",
            kind: "sign-in",
            now: new Date("2027-01-10T10:00:00Z"),
            since: new Date("2027-01-10T09:00:00Z"),
            数える種類: ["sign-in"],
            上限: { 同じ組: 5, 同じ宛先: 20 },
          }),
        ),
      ),
    );

    expect(結果.filter((受け付けた) => 受け付けた)).toHaveLength(5);
    expect(await テストDB().select().from(mailRequests)).toHaveLength(5);
  });
});
