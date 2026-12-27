import type { Mention } from "../mention/mention";
import type { UserDetail } from "../user/service";

export type NotificationKind = "pdLike" | "rePdLike" | "rePd" | "mention";

export type RawNotification = {
  readonly kind: NotificationKind;
  readonly actorUserId: string;
  readonly pdId: string;
  readonly rePdId: string | null;
  readonly content: string;
  readonly mentions: readonly Mention[];
  readonly createdAt: Date;
};

export type NotificationPage = {
  readonly items: RawNotification[];
  readonly nextCursor: string | undefined;
};

export type Notification = Omit<RawNotification, "content" | "mentions"> & {
  readonly excerpt: string;
  readonly actor: UserDetail;
};

export type NotificationListPage = {
  readonly items: Notification[];
  readonly nextCursor: string | undefined;
};
