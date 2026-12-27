import { createHmac } from "node:crypto";
import { and, count, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { Effect, Layer } from "effect";
import { uuidv7 } from "uuidv7";
import { mailRequests } from "#/db/schema";
import { DatabaseError } from "#/domain/errors";
import { メールアドレスをそろえる } from "#/domain/mail/address";
import { MailLedger } from "#/domain/mail/ledger";
import type { DbClient as DrizzleDb } from "#/lib/db";
import { toDatabaseError } from "../error-mapping";
import { DbClient } from "./client";

const ハッシュを計算する = ({
  secret,
  用途,
  value,
}: {
  secret: string;
  用途: "address" | "source";
  value: string;
}): string =>
  createHmac("sha256", secret)
    .update(`mail-requests:${用途}:${value}`)
    .digest("hex");

export const メール台帳を作る = ({
  db,
  secret,
}: {
  readonly db: DrizzleDb;
  readonly secret: string | undefined;
}): MailLedger["Service"] => {
  const 鍵: Effect.Effect<string, DatabaseError> = secret?.trim()
    ? Effect.succeed(secret)
    : Effect.fail(
        new DatabaseError({ message: "BETTER_AUTH_SECRET が設定されていない" }),
      );

  const 宛先のハッシュ = (address: string) =>
    鍵.pipe(
      Effect.map((secret) =>
        ハッシュを計算する({
          secret,
          用途: "address",
          value: メールアドレスをそろえる(address),
        }),
      ),
    );

  const 接続元のハッシュ = (source: string) =>
    鍵.pipe(
      Effect.map((secret) =>
        ハッシュを計算する({ secret, 用途: "source", value: source }),
      ),
    );

  return {
    上限の内なら要求を記録する: ({
      address,
      source,
      kind,
      now,
      since,
      数える種類,
      上限,
    }) =>
      Effect.gen(function* () {
        const addressHash = yield* 宛先のハッシュ(address);
        const sourceHash = yield* 接続元のハッシュ(source);
        const 数える範囲 = and(
          eq(mailRequests.addressHash, addressHash),
          gte(mailRequests.createdAt, since),
          inArray(mailRequests.kind, [...数える種類]),
        );
        const recorded = yield* Effect.tryPromise({
          try: () =>
            db.鍵ごとに順番に行う({
              鍵: `mail-requests:${addressHash}`,
              作る: (tx) =>
                tx
                  .insert(mailRequests)
                  .select(
                    tx
                      .select({
                        id: sql`${uuidv7()}::uuid`.as("id"),
                        addressHash: sql`${addressHash}`.as("address_hash"),
                        sourceHash: sql`${sourceHash}`.as("source_hash"),
                        kind: sql`${kind}`.as("kind"),
                        sentAt: sql`null::timestamptz`.as("sent_at"),
                        createdAt: sql`${now.toISOString()}::timestamptz`.as(
                          "created_at",
                        ),
                      })
                      .from(mailRequests)
                      .where(数える範囲)
                      .having(
                        and(
                          sql`count(*) < ${上限.同じ宛先}`,
                          sql`count(*) filter (where ${eq(mailRequests.sourceHash, sourceHash)}) < ${上限.同じ組}`,
                        ),
                      ),
                  )
                  .returning({ id: mailRequests.id }),
            }),
          catch: toDatabaseError,
        });
        return recorded.length > 0;
      }),

    要求を記録する: ({ address, source, kind, now }) =>
      Effect.gen(function* () {
        const addressHash = yield* 宛先のハッシュ(address);
        const sourceHash = yield* 接続元のハッシュ(source);
        yield* Effect.tryPromise({
          try: () =>
            db
              .insert(mailRequests)
              .values({ addressHash, sourceHash, kind, createdAt: now }),
          catch: toDatabaseError,
        });
      }),

    送信済みにする: ({ address, kind, now }) =>
      Effect.gen(function* () {
        const addressHash = yield* 宛先のハッシュ(address);
        const 最も新しい未送信の要求 = db
          .select({ id: mailRequests.id })
          .from(mailRequests)
          .where(
            and(
              eq(mailRequests.addressHash, addressHash),
              eq(mailRequests.kind, kind),
              isNull(mailRequests.sentAt),
            ),
          )
          .orderBy(desc(mailRequests.createdAt), desc(mailRequests.id))
          .limit(1)
          .for("update", { skipLocked: true });
        yield* Effect.tryPromise({
          try: () =>
            db
              .update(mailRequests)
              .set({ sentAt: now })
              .where(sql`${mailRequests.id} = (${最も新しい未送信の要求})`),
          catch: toDatabaseError,
        });
      }),

    送った数を数える: ({ since }) =>
      Effect.tryPromise({
        try: () =>
          db
            .select({
              全体: count(),
              窓口: sql`count(*) filter (where ${eq(mailRequests.kind, "support-request")})`.mapWith(
                Number,
              ),
            })
            .from(mailRequests)
            .where(gte(mailRequests.sentAt, since)),
        catch: toDatabaseError,
      }).pipe(Effect.map(([counts]) => counts)),
  };
};

export const MailLedgerLive = Layer.effect(
  MailLedger,
  Effect.gen(function* () {
    const db = yield* DbClient;
    return メール台帳を作る({ db, secret: process.env.BETTER_AUTH_SECRET });
  }),
);
