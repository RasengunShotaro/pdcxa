import { eq } from "drizzle-orm";
import { Effect, Layer } from "effect";
import { users } from "#/db/schema";
import { SupportRegistrantDirectory } from "#/domain/support/registrant";
import { toDatabaseError } from "../error-mapping";
import { DbClient } from "./client";

export const SupportRegistrantDirectoryLive = Layer.effect(
  SupportRegistrantDirectory,
  Effect.gen(function* () {
    const db = yield* DbClient;
    return {
      登録者を探す: (address) =>
        Effect.tryPromise({
          try: () =>
            db
              .select({ 名前: users.name, 登録アドレス: users.email })
              .from(users)
              .where(eq(users.email, address))
              .limit(1),
          catch: toDatabaseError,
        }).pipe(Effect.map(([found]) => found ?? null)),
    };
  }),
);
