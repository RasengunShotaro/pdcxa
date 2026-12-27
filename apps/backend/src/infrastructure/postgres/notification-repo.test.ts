import { Effect, Layer } from "effect";
import { uuidv7 } from "uuidv7";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import {
  pdLikes,
  pdMentions,
  pds,
  rePdLikes,
  rePdMentions,
  rePds,
} from "#/db/schema";
import { NotificationRepository } from "#/domain/notification/repository";
import type { DbClient as DrizzleDb } from "#/lib/db";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
} from "#/utils/test/setup-db";
import { DbClient } from "./client";
import { NotificationRepositoryLive } from "./notification-repo";

const レイヤー = (db: DrizzleDb) =>
  NotificationRepositoryLive.pipe(Layer.provide(Layer.succeed(DbClient, db)));

const ME = "me";
const OTHER = "other";

const 日時 = (iso: string) => new Date(iso);

describe("NotificationRepositoryLive", () => {
  const ctx = {} as {
    db: DrizzleDb;
    myPdId: string;
    othersPdId: string;
    myRePdId: string;
    othersRePdId: string;
  };

  const 一覧を取得する = (cursor?: string) =>
    Effect.runPromise(
      NotificationRepository.pipe(
        Effect.flatMap((repo) => repo.一覧を取得する({ userId: ME, cursor })),
        Effect.provide(レイヤー(ctx.db)),
      ),
    );

  const 未読件数を取得する = (lastSeenAt: Date) =>
    Effect.runPromise(
      NotificationRepository.pipe(
        Effect.flatMap((repo) =>
          repo.未読件数を取得する({ userId: ME, lastSeenAt }),
        ),
        Effect.provide(レイヤー(ctx.db)),
      ),
    );

  const 既読時刻を取得する = (userId: string) =>
    Effect.runPromise(
      NotificationRepository.pipe(
        Effect.flatMap((repo) => repo.既読時刻を取得する(userId)),
        Effect.provide(レイヤー(ctx.db)),
      ),
    );

  const 既読にする = (seenAt: Date) =>
    Effect.runPromise(
      NotificationRepository.pipe(
        Effect.flatMap((repo) => repo.既読にする({ userId: ME, seenAt })),
        Effect.provide(レイヤー(ctx.db)),
      ),
    );

  beforeAll(async () => {
    ctx.db = await テストDBを起動する();
  });

  beforeEach(async () => {
    await テストDBをリセットする(ctx.db);
    ctx.myPdId = uuidv7();
    ctx.othersPdId = uuidv7();
    ctx.myRePdId = uuidv7();
    ctx.othersRePdId = uuidv7();

    await ctx.db.insert(pds).values([
      {
        id: ctx.myPdId,
        content: "私のPD",
        createdAt: 日時("2026-06-20T00:00:00.000Z"),
        userId: ME,
      },
      {
        id: ctx.othersPdId,
        content: "他人のPD",
        createdAt: 日時("2026-06-20T00:00:00.000Z"),
        userId: OTHER,
      },
    ]);

    await ctx.db.insert(rePds).values([
      {
        id: ctx.myRePdId,
        pdId: ctx.othersPdId,
        content: "私のRePd",
        createdAt: 日時("2026-06-21T00:00:00.000Z"),
        userId: ME,
      },
      {
        id: ctx.othersRePdId,
        pdId: ctx.myPdId,
        content: "他人のRePd",
        createdAt: 日時("2026-06-22T00:00:00.000Z"),
        userId: OTHER,
      },
    ]);
  });

  afterEach(async () => {
    await テストDBをリセットする(ctx.db);
  });

  afterAll(async () => {
    await テストDBを削除する();
  });

  it("自分の投稿への他人の反応(いいね/RePd)を新しい順で拾う", async () => {
    await ctx.db.insert(pdLikes).values({
      targetPdId: ctx.myPdId,
      userId: OTHER,
      createdAt: 日時("2026-06-23T00:00:00.000Z"),
    });
    await ctx.db.insert(rePdLikes).values({
      targetRePdId: ctx.myRePdId,
      userId: OTHER,
      createdAt: 日時("2026-06-24T00:00:00.000Z"),
    });

    const page = await 一覧を取得する();

    expect(page.items.map((item) => item.kind)).toEqual([
      "rePdLike",
      "pdLike",
      "rePd",
    ]);
    expect(page.items.every((item) => item.actorUserId === OTHER)).toBe(true);
    expect(page.nextCursor).toBeUndefined();
  });

  it("他人の投稿への反応は拾わない", async () => {
    await ctx.db.insert(pdLikes).values({
      targetPdId: ctx.othersPdId,
      userId: "stranger",
      createdAt: 日時("2026-06-23T00:00:00.000Z"),
    });

    const page = await 一覧を取得する();

    expect(page.items).toHaveLength(1);
    expect(page.items[0].kind).toBe("rePd");
  });

  it("自分自身の反応(自己いいね/自己RePd)は通知に含めない", async () => {
    await ctx.db.insert(pdLikes).values({
      targetPdId: ctx.myPdId,
      userId: ME,
      createdAt: 日時("2026-06-23T00:00:00.000Z"),
    });

    const page = await 一覧を取得する();

    expect(page.items.every((item) => item.actorUserId !== ME)).toBe(true);
    expect(page.items).toHaveLength(1);
    expect(page.items[0].kind).toBe("rePd");
  });

  it("未読件数は last_seen より後の反応だけ数える", async () => {
    await ctx.db.insert(pdLikes).values({
      targetPdId: ctx.myPdId,
      userId: OTHER,
      createdAt: 日時("2026-06-23T00:00:00.000Z"),
    });

    expect(await 未読件数を取得する(日時("2026-06-22T12:00:00.000Z"))).toBe(1);
    expect(await 未読件数を取得する(日時("2026-06-19T00:00:00.000Z"))).toBe(2);
    expect(await 未読件数を取得する(日時("2026-06-30T00:00:00.000Z"))).toBe(0);
  });

  it("既読時刻は未設定なら null、既読化で upsert される", async () => {
    expect(await 既読時刻を取得する(ME)).toBeNull();

    await 既読にする(日時("2026-06-25T00:00:00.000Z"));
    expect(await 既読時刻を取得する(ME)).toEqual(
      日時("2026-06-25T00:00:00.000Z"),
    );

    await 既読にする(日時("2026-06-26T00:00:00.000Z"));
    expect(await 既読時刻を取得する(ME)).toEqual(
      日時("2026-06-26T00:00:00.000Z"),
    );
  });

  it("同一時刻の反応がページ境界をまたいでも取りこぼさない", async () => {
    const sameTime = 日時("2026-06-23T00:00:00.000Z");
    const likerIds = Array.from(
      { length: 25 },
      (_, index) => `liker-${String(index).padStart(2, "0")}`,
    );
    await ctx.db.insert(pdLikes).values(
      likerIds.map((userId) => ({
        targetPdId: ctx.myPdId,
        userId,
        createdAt: sameTime,
      })),
    );

    const seen = new Set<string>();
    let cursor: string | undefined;
    for (let guard = 0; guard < 10; guard += 1) {
      const page = await 一覧を取得する(cursor);
      for (const item of page.items) {
        seen.add(`${item.kind}:${item.pdId}:${item.actorUserId}`);
      }
      if (!page.nextCursor) {
        break;
      }
      cursor = page.nextCursor;
    }

    const pdLikeActors = [...seen].filter((key) => key.startsWith("pdLike:"));
    expect(pdLikeActors).toHaveLength(25);
  });

  it("他人のPDとRePdでのメンションを拾う", async () => {
    const 他人のRePdId = uuidv7();
    await ctx.db.insert(rePds).values({
      id: 他人のRePdId,
      pdId: ctx.othersPdId,
      content: "@me どう思う？",
      createdAt: 日時("2026-06-24T00:00:00.000Z"),
      userId: OTHER,
    });
    await ctx.db
      .insert(pdMentions)
      .values({ targetPdId: ctx.othersPdId, userId: ME, handle: "me" });
    await ctx.db
      .insert(rePdMentions)
      .values({ targetRePdId: 他人のRePdId, userId: ME, handle: "me" });

    const page = await 一覧を取得する();

    expect(page.items.filter((item) => item.kind === "mention")).toMatchObject([
      {
        pdId: ctx.othersPdId,
        rePdId: 他人のRePdId,
        content: "@me どう思う？",
        mentions: [{ handle: "me", userId: ME }],
      },
      {
        pdId: ctx.othersPdId,
        rePdId: null,
        content: "他人のPD",
        mentions: [{ handle: "me", userId: ME }],
      },
    ]);
  });

  it("自分で自分をメンションしても一覧に出ない", async () => {
    await ctx.db
      .insert(pdMentions)
      .values({ targetPdId: ctx.myPdId, userId: ME, handle: "me" });
    await ctx.db
      .insert(rePdMentions)
      .values({ targetRePdId: ctx.myRePdId, userId: ME, handle: "me" });

    const page = await 一覧を取得する();

    expect(page.items.map((item) => item.kind)).toEqual(["rePd"]);
  });

  it("自分で自分をメンションしても未読に数えない", async () => {
    await ctx.db
      .insert(pdMentions)
      .values({ targetPdId: ctx.myPdId, userId: ME, handle: "me" });
    await ctx.db
      .insert(rePdMentions)
      .values({ targetRePdId: ctx.myRePdId, userId: ME, handle: "me" });

    const count = await 未読件数を取得する(日時("2026-06-19T00:00:00.000Z"));

    expect(count).toBe(1);
  });

  it("他人の PD と RePd でのメンションを未読に数える", async () => {
    const 他人のRePdId = uuidv7();
    await ctx.db.insert(rePds).values({
      id: 他人のRePdId,
      pdId: ctx.othersPdId,
      content: "@me",
      createdAt: 日時("2026-06-24T00:00:00.000Z"),
      userId: OTHER,
    });
    await ctx.db
      .insert(pdMentions)
      .values({ targetPdId: ctx.othersPdId, userId: ME, handle: "me" });
    await ctx.db
      .insert(rePdMentions)
      .values({ targetRePdId: 他人のRePdId, userId: ME, handle: "me" });

    const count = await 未読件数を取得する(日時("2026-06-19T00:00:00.000Z"));

    expect(count).toBe(3);
  });

  it("自分のPDへのRePdでメンションされたら通知を1件にまとめる", async () => {
    await ctx.db
      .insert(rePdMentions)
      .values({ targetRePdId: ctx.othersRePdId, userId: ME, handle: "me" });

    const page = await 一覧を取得する();

    expect(page.items.map((item) => item.kind)).toEqual(["mention"]);
  });

  it("自分のPDへのRePdでメンションされたら未読を1件と数える", async () => {
    await ctx.db
      .insert(rePdMentions)
      .values({ targetRePdId: ctx.othersRePdId, userId: ME, handle: "me" });

    const count = await 未読件数を取得する(日時("2026-06-19T00:00:00.000Z"));

    expect(count).toBe(1);
  });

  it("自分のPDへのRePdで別の人がメンションされたら RePd の通知にする", async () => {
    await ctx.db.insert(rePdMentions).values({
      targetRePdId: ctx.othersRePdId,
      userId: "stranger",
      handle: "stranger",
    });

    const page = await 一覧を取得する();

    expect(page.items.map((item) => item.kind)).toEqual(["rePd"]);
  });

  it("同じ日時のメンションが21件あっても2ページで重複も抜けもない", async () => {
    const pdIds = Array.from({ length: 21 }, () => uuidv7());
    await ctx.db.insert(pds).values(
      pdIds.map((id) => ({
        id,
        content: "@me",
        createdAt: 日時("2026-06-25T00:00:00.000Z"),
        userId: OTHER,
      })),
    );
    await ctx.db
      .insert(pdMentions)
      .values(
        pdIds.map((targetPdId) => ({ targetPdId, userId: ME, handle: "me" })),
      );

    const 前のページ = await 一覧を取得する();
    const 次のページ = await 一覧を取得する(前のページ.nextCursor);

    const 届いたPD = [...前のページ.items, ...次のページ.items]
      .filter((item) => item.kind === "mention")
      .map((item) => item.pdId);
    expect(届いたPD.toSorted()).toEqual(pdIds.toSorted());
  });
});
