import { Effect } from "effect";
import { AuthContext } from "#/domain/auth/principal";
import { 本文のメンションを置き換える } from "#/domain/mention/mention";
import { 抜粋にする } from "#/domain/notification/excerpt";
import { NotificationRepository } from "#/domain/notification/repository";
import type {
  Notification,
  RawNotification,
} from "#/domain/notification/types";
import { type UserDetail, UserDirectory } from "#/domain/user/service";

const 不明な行為者 = (userId: string): UserDetail => ({
  id: userId,
  firstName: null,
  lastName: null,
  imageUrl: "",
  userName: null,
  badges: [],
});

export const 通知にユーザーを反映する = ({
  items,
  users,
}: {
  readonly items: readonly RawNotification[];
  readonly users: readonly UserDetail[];
}): Notification[] => {
  const userMap = new Map(users.map((user) => [user.id, user]));

  return items.map(({ content, mentions, ...item }) => {
    const 今のID = new Map(
      mentions.map(({ handle, userId }) => [
        handle,
        userMap.get(userId)?.userName ?? undefined,
      ]),
    );
    return {
      ...item,
      excerpt: 抜粋にする(
        本文のメンションを置き換える({
          content,
          置き換え先: (handle) => 今のID.get(handle),
        }),
      ),
      actor: userMap.get(item.actorUserId) ?? 不明な行為者(item.actorUserId),
    };
  });
};

export const 通知一覧を取得する = ({ cursor }: { readonly cursor?: string }) =>
  Effect.gen(function* () {
    const repo = yield* NotificationRepository;
    const directory = yield* UserDirectory;
    const { userId } = yield* AuthContext;

    const page = yield* repo.一覧を取得する({ userId, cursor });

    const userIds = [
      ...new Set(
        page.items.flatMap((item) => [
          item.actorUserId,
          ...item.mentions.map((mention) => mention.userId),
        ]),
      ),
    ];
    const users =
      userIds.length > 0
        ? yield* directory.ユーザーID一覧で取得する(userIds)
        : [];

    return {
      items: 通知にユーザーを反映する({ items: page.items, users }),
      nextCursor: page.nextCursor,
    };
  });
