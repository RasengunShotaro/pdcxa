import { createHash } from "node:crypto";
import { and, eq, isNull, or } from "drizzle-orm";
import { Effect, Layer } from "effect";
import { invitations, users } from "#/db/schema";
import { InvitationRepository } from "#/domain/invitation/repository";
import { toDatabaseError } from "../error-mapping";
import { DbClient } from "./client";

const ハッシュを計算する = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

export const InvitationRepositoryLive = Layer.effect(
  InvitationRepository,
  Effect.gen(function* () {
    const db = yield* DbClient;

    return {
      登録済みのアドレスか: (email) =>
        Effect.tryPromise({
          try: () =>
            db
              .select({ id: users.id })
              .from(users)
              .where(eq(users.email, email))
              .limit(1),
          catch: toDatabaseError,
        }).pipe(Effect.map((rows) => rows.length > 0)),

      前の招待を無効にして保存する: ({
        email,
        token,
        invitedBy,
        expiresAt,
        now,
      }) => {
        // Neon の HTTP 接続ではトランザクションを使えないので、1 つの文で無効化と保存を行う
        const 無効にした招待 = db.$with("revoked_invitations").as(
          db
            .update(invitations)
            .set({ revokedAt: now })
            .where(
              and(
                eq(invitations.email, email),
                isNull(invitations.acceptedAt),
                isNull(invitations.revokedAt),
              ),
            )
            .returning({ id: invitations.id }),
        );
        return Effect.tryPromise({
          try: () =>
            db
              .with(無効にした招待)
              .insert(invitations)
              .values({
                email,
                tokenHash: ハッシュを計算する(token),
                invitedBy,
                expiresAt,
                createdAt: now,
              }),
          catch: toDatabaseError,
        }).pipe(Effect.asVoid);
      },

      トークンで招待を探す: (token) =>
        Effect.tryPromise({
          try: () =>
            db
              .select({
                id: invitations.id,
                email: invitations.email,
                expiresAt: invitations.expiresAt,
                acceptedAt: invitations.acceptedAt,
                revokedAt: invitations.revokedAt,
              })
              .from(invitations)
              .where(eq(invitations.tokenHash, ハッシュを計算する(token))),
          catch: toDatabaseError,
        }).pipe(Effect.map(([found]) => found ?? null)),

      招待を使用済みにする: ({ id, email, now }) =>
        Effect.tryPromise({
          try: () =>
            db
              .update(invitations)
              .set({ acceptedAt: now })
              .where(
                and(
                  isNull(invitations.acceptedAt),
                  or(
                    eq(invitations.id, id),
                    and(
                      eq(invitations.email, email),
                      isNull(invitations.revokedAt),
                    ),
                  ),
                ),
              ),
          catch: toDatabaseError,
        }).pipe(Effect.asVoid),
    };
  }),
);
