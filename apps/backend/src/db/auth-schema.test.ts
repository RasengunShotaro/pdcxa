import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { passkeys, sessions, users } from "#/db/schema";
import type { DbClient } from "#/lib/db";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
} from "#/utils/test/setup-db";

const aUser = (overrides: Partial<typeof users.$inferInsert> = {}) => ({
  id: "u1",
  email: "a@example.com",
  name: "山田太郎",
  ...overrides,
});

const aSession = (overrides: Partial<typeof sessions.$inferInsert> = {}) => ({
  id: "s1",
  token: "token-1",
  userId: "u1",
  expiresAt: new Date("2027-01-01T00:00:00Z"),
  ...overrides,
});

const aPasskey = (overrides: Partial<typeof passkeys.$inferInsert> = {}) => ({
  id: "p1",
  publicKey: "public-key",
  userId: "u1",
  credentialID: "credential-1",
  counter: 0,
  deviceType: "singleDevice",
  backedUp: false,
  ...overrides,
});

describe("認証の表", () => {
  const ctx: { db?: DbClient } = {};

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
  });

  afterAll(async () => {
    await テストDBを削除する();
  });

  it("ID の大文字と小文字だけが違う利用者は登録できない", async () => {
    const db = テストDB();
    await db
      .insert(users)
      .values(aUser({ id: "u1", email: "a@example.com", userName: "Taro" }));

    const 登録 = db
      .insert(users)
      .values(aUser({ id: "u2", email: "b@example.com", userName: "taro" }));

    await expect(登録).rejects.toThrow();
  });

  it("ID を設定していない利用者は複数いてよい", async () => {
    const db = テストDB();

    await db
      .insert(users)
      .values([
        aUser({ id: "u1", email: "a@example.com", userName: null }),
        aUser({ id: "u2", email: "b@example.com", userName: null }),
      ]);

    expect(await db.select().from(users)).toHaveLength(2);
  });

  it("利用者を消すと、その人のセッションとパスキーも消える", async () => {
    const db = テストDB();
    await db
      .insert(users)
      .values([
        aUser({ id: "u1", email: "a@example.com" }),
        aUser({ id: "u2", email: "b@example.com" }),
      ]);
    await db
      .insert(sessions)
      .values([
        aSession({ id: "s1", token: "token-1", userId: "u1" }),
        aSession({ id: "s2", token: "token-2", userId: "u2" }),
      ]);
    await db
      .insert(passkeys)
      .values([
        aPasskey({ id: "p1", credentialID: "credential-1", userId: "u1" }),
        aPasskey({ id: "p2", credentialID: "credential-2", userId: "u2" }),
      ]);

    await db.delete(users).where(eq(users.id, "u1"));

    expect({
      sessions: await db.select({ userId: sessions.userId }).from(sessions),
      passkeys: await db.select({ userId: passkeys.userId }).from(passkeys),
    }).toEqual({
      sessions: [{ userId: "u2" }],
      passkeys: [{ userId: "u2" }],
    });
  });
});
