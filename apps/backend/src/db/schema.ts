import {
  type AnyPgColumn,
  index,
  pgTable,
  primaryKey,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";

export * from "./auth-schema";

export const pds = pgTable(
  "pds",
  {
    id: uuid("id").primaryKey().$defaultFn(uuidv7),
    content: varchar("content").notNull(),
    createdAt: timestamp("created_at").notNull(),
    userId: varchar("user_id").notNull(),
    imageFileName: varchar("image_file_name"),
    quotedPdId: uuid("quoted_pd_id").references((): AnyPgColumn => pds.id),
  },
  (table) => [index("pds_quoted_pd_id_idx").on(table.quotedPdId)],
);

export const rePds = pgTable("repds", {
  id: uuid("id").primaryKey().$defaultFn(uuidv7),
  pdId: uuid("pd_id")
    .notNull()
    .references(() => pds.id),
  content: varchar("content").notNull(),
  createdAt: timestamp("created_at").notNull(),
  userId: varchar("user_id").notNull(),
});

export const pdLikes = pgTable(
  "pd_likes",
  {
    targetPdId: uuid("target_pd_id")
      .notNull()
      .references(() => pds.id),
    userId: varchar("user_id").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.targetPdId, table.userId] })],
);

export const rePdLikes = pgTable(
  "repd_likes",
  {
    targetRePdId: uuid("target_repd_id")
      .notNull()
      .references(() => rePds.id),
    userId: varchar("user_id").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.targetRePdId, table.userId] })],
);

export const pdBookmarks = pgTable(
  "pd_bookmarks",
  {
    targetPdId: uuid("target_pd_id")
      .notNull()
      .references(() => pds.id),
    userId: varchar("user_id").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.targetPdId, table.userId] }),
    index("pd_bookmarks_user_id_saved_idx").on(
      table.userId,
      table.createdAt.desc().nullsFirst(),
      table.targetPdId.desc().nullsFirst(),
    ),
  ],
);

export const pdMentions = pgTable(
  "pd_mentions",
  {
    targetPdId: uuid("target_pd_id")
      .notNull()
      .references(() => pds.id),
    userId: varchar("user_id").notNull(),
    handle: varchar("handle").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.targetPdId, table.userId] }),
    index("pd_mentions_user_id_idx").on(table.userId),
  ],
);

export const rePdMentions = pgTable(
  "repd_mentions",
  {
    targetRePdId: uuid("target_repd_id")
      .notNull()
      .references(() => rePds.id),
    userId: varchar("user_id").notNull(),
    handle: varchar("handle").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.targetRePdId, table.userId] }),
    index("repd_mentions_user_id_idx").on(table.userId),
  ],
);

export const notificationSeen = pgTable("notification_seen", {
  userId: varchar("user_id").primaryKey(),
  lastSeenAt: timestamp("last_notifications_seen_at").notNull(),
});
