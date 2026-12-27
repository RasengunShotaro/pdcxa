import { asc } from "drizzle-orm";
import { Effect, Result } from "effect";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { mailRequests } from "#/db/schema";
import { DatabaseError } from "#/domain/errors";
import type { メールの種類 } from "#/domain/mail/sender";
import type { DbClient as DrizzleDb } from "#/lib/db";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
} from "#/utils/test/setup-db";
import { メール台帳を作る } from "./mail-ledger";

const 時刻 = (time: string) => new Date(`2027-01-10T${time}Z`);

type 要求 = {
  address: string;
  source: string;
  kind: メールの種類;
  now: Date;
};

const aRequest = (overrides: Partial<要求> = {}): 要求 => ({
  address: "taro@example.com",
  source: "203.0.113.1",
  kind: "sign-in",
  now: 時刻("10:00:00"),
  ...overrides,
});

describe("メール台帳を作る", () => {
  const ctx: { db?: DrizzleDb } = {};

  const テストDB = () => {
    if (!ctx.db) {
      throw new Error("テストDBが起動していない");
    }
    return ctx.db;
  };

  const 台帳 = (secret: string | undefined = "test-secret") =>
    メール台帳を作る({ db: テストDB(), secret });

  const 記録する = async (...requests: 要求[]) => {
    for (const request of requests) {
      await Effect.runPromise(台帳().要求を記録する(request));
    }
  };

  type 上限つきの要求 = Parameters<
    ReturnType<typeof 台帳>["上限の内なら要求を記録する"]
  >[0];

  const aLimitedRequest = (
    overrides: Partial<上限つきの要求> = {},
  ): 上限つきの要求 => ({
    ...aRequest(),
    since: 時刻("09:00:00"),
    数える種類: ["sign-in"],
    上限: { 同じ組: 100, 同じ宛先: 100 },
    ...overrides,
  });

  const 上限の内なら記録する = (overrides: Partial<上限つきの要求> = {}) =>
    Effect.runPromise(
      台帳().上限の内なら要求を記録する(aLimitedRequest(overrides)),
    );

  const 保存された要求 = () =>
    テストDB().select().from(mailRequests).orderBy(asc(mailRequests.createdAt));

  beforeAll(async () => {
    ctx.db = await テストDBを起動する();
  });

  beforeEach(async () => {
    await テストDBをリセットする(テストDB());
  });

  afterAll(async () => {
    await テストDBを削除する();
  });

  describe("要求を記録する", () => {
    it("種類と時刻を、未送信として残す", async () => {
      await 記録する(aRequest({ kind: "invitation", now: 時刻("10:00:00") }));

      expect(await 保存された要求()).toMatchObject([
        { kind: "invitation", sentAt: null, createdAt: 時刻("10:00:00") },
      ]);
    });

    it("メールアドレスと接続元は、元の値を残さない", async () => {
      await 記録する(
        aRequest({ address: "taro@example.com", source: "203.0.113.1" }),
      );

      const 保存された値 = JSON.stringify(await 保存された要求());

      expect(保存された値).not.toContain("taro");
      expect(保存された値).not.toContain("203.0.113.1");
    });

    it("メールアドレスと接続元が同じ文字列でも、違う値で残す", async () => {
      await 記録する(aRequest({ address: "same", source: "same" }));

      const [saved] = await 保存された要求();

      expect(saved?.addressHash).toMatch(/^[0-9a-f]{64}$/);
      expect(saved?.sourceHash).toMatch(/^[0-9a-f]{64}$/);
      expect(saved?.addressHash).not.toBe(saved?.sourceHash);
    });

    it("鍵が違えば、同じメールアドレスでも違う値で残す", async () => {
      await Effect.runPromise(台帳("secret-a").要求を記録する(aRequest()));
      await Effect.runPromise(台帳("secret-b").要求を記録する(aRequest()));

      const saved = await 保存された要求();

      expect(new Set(saved.map(({ addressHash }) => addressHash)).size).toBe(2);
    });
  });

  describe("上限の内なら要求を記録する", () => {
    it("記録がまだ無くても、種類と時刻を未送信として残す", async () => {
      const 受け付けた = await 上限の内なら記録する({
        kind: "invitation",
        now: 時刻("10:00:00.123"),
      });

      expect(受け付けた).toBe(true);
      expect(await 保存された要求()).toMatchObject([
        { kind: "invitation", sentAt: null, createdAt: 時刻("10:00:00.123") },
      ]);
    });

    it.each([
      [
        "接続元も同じ要求が 2 件で上限が 3 件",
        { 同じ組: 3, 同じ宛先: 9 },
        true,
      ],
      [
        "接続元も同じ要求が 2 件で上限が 2 件",
        { 同じ組: 2, 同じ宛先: 9 },
        false,
      ],
      ["同じ宛先の要求が 3 件で上限が 4 件", { 同じ組: 9, 同じ宛先: 4 }, true],
      ["同じ宛先の要求が 3 件で上限が 3 件", { 同じ組: 9, 同じ宛先: 3 }, false],
    ])("%sなら、受け付けるかは %o・%s", async (_, 上限, 期待) => {
      await 記録する(
        aRequest({ source: "203.0.113.1" }),
        aRequest({ source: "203.0.113.1" }),
        aRequest({ source: "198.51.100.7" }),
        aRequest({ address: "hanako@example.com", source: "203.0.113.1" }),
      );

      const 受け付けた = await 上限の内なら記録する({
        source: "203.0.113.1",
        上限,
      });

      expect(受け付けた).toBe(期待);
    });

    it("断った要求は残さない", async () => {
      await 記録する(aRequest());

      await 上限の内なら記録する({ 上限: { 同じ組: 1, 同じ宛先: 9 } });

      expect(await 保存された要求()).toHaveLength(1);
    });

    const 一件まで = { 同じ組: 1, 同じ宛先: 1 };

    it("表記が違うだけのメールアドレスを、同じ宛先として数える", async () => {
      await 記録する(aRequest({ address: " Taro@Example.COM " }));

      expect(
        await 上限の内なら記録する({
          address: "taro@EXAMPLE.com",
          上限: 一件まで,
        }),
      ).toBe(false);
    });

    it.each([
      ["08:59:59.999", true],
      ["09:00:00", false],
    ])(
      "9 時から数えるとき、%s の要求が 1 件あっても受け付けるかは %s",
      async (time, 期待) => {
        await 記録する(aRequest({ now: 時刻(time) }));

        expect(
          await 上限の内なら記録する({
            since: 時刻("09:00:00"),
            上限: 一件まで,
          }),
        ).toBe(期待);
      },
    );

    it("数える種類に入っていない要求は、上限に含めない", async () => {
      await 記録する(aRequest({ kind: "support-request" }));

      expect(
        await 上限の内なら記録する({
          数える種類: ["sign-in", "change-email"],
          上限: 一件まで,
        }),
      ).toBe(true);
    });

    it("同時に 30 件届いても、ちょうど上限の数だけを受け付ける", async () => {
      const 結果 = await Promise.all(
        Array.from({ length: 30 }, () =>
          上限の内なら記録する({ 上限: { 同じ組: 5, 同じ宛先: 20 } }),
        ),
      );

      expect(結果.filter((受け付けた) => 受け付けた)).toHaveLength(5);
      expect(await 保存された要求()).toHaveLength(5);
    });
  });

  describe("送信済みにする", () => {
    const 送信時刻 = async () =>
      (await 保存された要求()).map(({ sentAt }) => sentAt);

    it("まだ送っていない最も新しい 1 件だけに、送った時刻を入れる", async () => {
      await 記録する(
        aRequest({ now: 時刻("10:00:00") }),
        aRequest({ now: 時刻("10:01:00") }),
        aRequest({ now: 時刻("10:02:00") }),
      );
      const 送信済みにする = (now: Date) =>
        Effect.runPromise(
          台帳().送信済みにする({
            address: "Taro@example.com",
            kind: "sign-in",
            now,
          }),
        );

      await 送信済みにする(時刻("10:03:00"));
      await 送信済みにする(時刻("10:04:00"));

      expect(await 送信時刻()).toEqual([
        null,
        時刻("10:04:00"),
        時刻("10:03:00"),
      ]);
    });

    it("同時に 5 通送り終えても、5 件とも送信済みになる", async () => {
      await 記録する(...Array.from({ length: 5 }, () => aRequest()));

      await Promise.all(
        Array.from({ length: 5 }, () =>
          Effect.runPromise(
            台帳().送信済みにする({
              address: "taro@example.com",
              kind: "sign-in",
              now: 時刻("10:03:00"),
            }),
          ),
        ),
      );

      expect(await 送信時刻()).toEqual(
        Array.from({ length: 5 }, () => 時刻("10:03:00")),
      );
    });

    it("宛先や種類が違う要求は、未送信のままにする", async () => {
      await 記録する(
        aRequest({ now: 時刻("10:00:00") }),
        aRequest({ now: 時刻("10:01:00"), address: "hanako@example.com" }),
        aRequest({ now: 時刻("10:02:00"), kind: "change-email" }),
      );

      await Effect.runPromise(
        台帳().送信済みにする({
          address: "taro@example.com",
          kind: "sign-in",
          now: 時刻("10:03:00"),
        }),
      );

      expect(await 送信時刻()).toEqual([時刻("10:03:00"), null, null]);
    });
  });

  describe("送った数を数える", () => {
    it("送った時刻で数え、窓口の分を分け、未送信は入れない", async () => {
      const 送る = async (request: 要求, 送信: Date) => {
        await 記録する(request);
        await Effect.runPromise(
          台帳().送信済みにする({ ...request, now: 送信 }),
        );
      };
      await 送る(aRequest({ now: 時刻("08:59:00") }), 時刻("08:59:59"));
      await 送る(aRequest({ now: 時刻("08:59:59") }), 時刻("09:00:00"));
      await 送る(aRequest({ kind: "invitation" }), 時刻("10:00:01"));
      await 送る(aRequest({ kind: "support-request" }), 時刻("10:00:01"));
      await 記録する(aRequest(), aRequest({ kind: "support-request" }));

      const counts = await Effect.runPromise(
        台帳().送った数を数える({ since: 時刻("09:00:00") }),
      );

      expect(counts).toEqual({ 全体: 3, 窓口: 1 });
    });
  });

  describe("鍵が無いとき", () => {
    it.each(["", "  "])(
      "鍵が %j なら、足りない設定の名前を伝えて記録しない",
      async (secret) => {
        const result = await Effect.runPromise(
          Effect.result(台帳(secret).要求を記録する(aRequest())),
        );

        expect(result).toEqual(
          Result.fail(
            new DatabaseError({
              message: "BETTER_AUTH_SECRET が設定されていない",
            }),
          ),
        );
        expect(await 保存された要求()).toEqual([]);
      },
    );

    it("鍵が渡されなければ、上限を確かめるときに足りない設定の名前を伝える", async () => {
      const result = await Effect.runPromise(
        Effect.result(
          メール台帳を作る({
            db: テストDB(),
            secret: undefined,
          }).上限の内なら要求を記録する(aLimitedRequest()),
        ),
      );

      expect(result).toEqual(
        Result.fail(
          new DatabaseError({
            message: "BETTER_AUTH_SECRET が設定されていない",
          }),
        ),
      );
    });
  });
});
