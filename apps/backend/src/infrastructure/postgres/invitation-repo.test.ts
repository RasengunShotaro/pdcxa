import { asc } from "drizzle-orm";
import { Effect, Layer } from "effect";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { invitations, users } from "#/db/schema";
import { InvitationRepository } from "#/domain/invitation/repository";
import type { DbClient as DrizzleDb } from "#/lib/db";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
} from "#/utils/test/setup-db";
import { DbClient } from "./client";
import { InvitationRepositoryLive } from "./invitation-repo";

const 時刻 = (time: string) => new Date(`2027-01-10T${time}Z`);

type 保存する招待 = Parameters<
  InvitationRepository["Service"]["前の招待を無効にして保存する"]
>[0];

const anInvitation = (overrides: Partial<保存する招待> = {}): 保存する招待 => ({
  email: "hanako@example.com",
  token: "token-1",
  invitedBy: "taro",
  expiresAt: new Date("2027-02-09T10:00:00Z"),
  now: 時刻("10:00:00"),
  ...overrides,
});

describe("InvitationRepositoryLive", () => {
  const ctx: { db?: DrizzleDb } = {};

  const テストDB = () => {
    if (!ctx.db) {
      throw new Error("テストDBが起動していない");
    }
    return ctx.db;
  };

  const 実行する = <A, E>(
    use: (repo: InvitationRepository["Service"]) => Effect.Effect<A, E>,
  ) =>
    Effect.runPromise(
      InvitationRepository.pipe(
        Effect.flatMap(use),
        Effect.provide(
          InvitationRepositoryLive.pipe(
            Layer.provide(Layer.succeed(DbClient, テストDB())),
          ),
        ),
      ),
    );

  const 保存する = (overrides: Partial<保存する招待> = {}) =>
    実行する((repo) =>
      repo.前の招待を無効にして保存する(anInvitation(overrides)),
    );

  const 探す = (token: string) =>
    実行する((repo) => repo.トークンで招待を探す(token));

  const 使用済みにする = async ({
    token,
    now,
  }: {
    token: string;
    now: Date;
  }) => {
    const found = await 探す(token);
    if (!found) {
      throw new Error("招待が見つからない");
    }
    await 実行する((repo) =>
      repo.招待を使用済みにする({ id: found.id, email: found.email, now }),
    );
  };

  const 保存された招待 = () =>
    テストDB().select().from(invitations).orderBy(asc(invitations.createdAt));

  beforeAll(async () => {
    ctx.db = await テストDBを起動する();
  });

  beforeEach(async () => {
    await テストDBをリセットする(テストDB());
  });

  afterAll(async () => {
    await テストDBを削除する();
  });

  describe("前の招待を無効にして保存する", () => {
    it("トークンは、SHA-256 のハッシュだけを残す", async () => {
      await 保存する({ token: "abc" });

      const saved = await 保存された招待();

      expect(saved).toMatchObject([
        {
          tokenHash:
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
        },
      ]);
    });

    it("同じ宛先の未使用の招待だけを、無効にする", async () => {
      await 保存する({ token: "古い", now: 時刻("10:00:00") });
      await 保存する({
        token: "別の人",
        email: "jiro@example.com",
        now: 時刻("10:01:00"),
      });

      await 保存する({ token: "新しい", now: 時刻("10:02:00") });

      expect(
        (await 保存された招待()).map(({ email, revokedAt }) => ({
          email,
          revokedAt,
        })),
      ).toEqual([
        { email: "hanako@example.com", revokedAt: 時刻("10:02:00") },
        { email: "jiro@example.com", revokedAt: null },
        { email: "hanako@example.com", revokedAt: null },
      ]);
    });

    it("使用済みの招待と、無効にした時刻は、そのまま残す", async () => {
      await 保存する({ token: "使用済み", now: 時刻("10:00:00") });
      await 使用済みにする({ token: "使用済み", now: 時刻("10:01:00") });
      await 保存する({ token: "無効", now: 時刻("10:02:00") });
      await 保存する({ token: "次", now: 時刻("10:03:00") });

      await 保存する({ token: "最後", now: 時刻("10:04:00") });

      expect(
        (await 保存された招待()).map(({ acceptedAt, revokedAt }) => ({
          acceptedAt,
          revokedAt,
        })),
      ).toEqual([
        { acceptedAt: 時刻("10:01:00"), revokedAt: null },
        { acceptedAt: null, revokedAt: 時刻("10:03:00") },
        { acceptedAt: null, revokedAt: 時刻("10:04:00") },
        { acceptedAt: null, revokedAt: null },
      ]);
    });
  });

  describe("トークンで招待を探す", () => {
    it("トークンが合う招待の、宛先と状態を返す", async () => {
      await 保存する({ token: "token-1", email: "hanako@example.com" });
      await 保存する({ token: "token-2", email: "jiro@example.com" });

      expect(await 探す("token-1")).toEqual({
        id: expect.any(String),
        email: "hanako@example.com",
        expiresAt: new Date("2027-02-09T10:00:00Z"),
        acceptedAt: null,
        revokedAt: null,
      });
    });

    it("トークンが合わなければ、無いと返す", async () => {
      await 保存する({ token: "token-1" });

      expect(await 探す("token-x")).toBeNull();
    });
  });

  describe("招待を使用済みにする", () => {
    it("最初に使った時刻を残し、後から上書きしない", async () => {
      await 保存する({ token: "token-1" });

      await 使用済みにする({ token: "token-1", now: 時刻("11:00:00") });
      await 使用済みにする({ token: "token-1", now: 時刻("12:00:00") });

      expect(await 探す("token-1")).toMatchObject({
        acceptedAt: 時刻("11:00:00"),
      });
    });

    it("同じ宛先でも無効にした招待と、ほかの宛先の招待は、使用済みにしない", async () => {
      await 保存する({ token: "無効", now: 時刻("10:00:00") });
      await 保存する({ token: "有効", now: 時刻("10:01:00") });
      await 保存する({
        token: "別の人",
        email: "jiro@example.com",
        now: 時刻("10:02:00"),
      });

      await 使用済みにする({ token: "有効", now: 時刻("11:00:00") });

      expect(
        (await 保存された招待()).map(({ acceptedAt }) => acceptedAt),
      ).toEqual([null, 時刻("11:00:00"), null]);
    });
  });

  describe("登録済みのアドレスか", () => {
    it.each([
      ["taro@example.com", true],
      ["hanako@example.com", false],
    ])("taro だけがいるとき、%s は %s", async (email, expected) => {
      await テストDB()
        .insert(users)
        .values({ id: "taro", email: "taro@example.com", name: "太郎" });

      expect(await 実行する((repo) => repo.登録済みのアドレスか(email))).toBe(
        expected,
      );
    });
  });
});
