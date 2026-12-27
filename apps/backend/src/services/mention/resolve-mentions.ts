import { Effect } from "effect";
import { MentionTargetsUnavailableError } from "#/domain/errors";
import {
  type Mention,
  本文からメンションのIDを取り出す,
} from "#/domain/mention/mention";
import { UserDirectory } from "#/domain/user/service";

export const 本文のメンション先を決める = (content: string) =>
  Effect.gen(function* () {
    const handles = 本文からメンションのIDを取り出す(content);
    if (handles.length === 0) {
      return [];
    }

    const directory = yield* UserDirectory;
    const users = yield* directory
      .ユーザー名一覧で取得する(handles)
      .pipe(
        Effect.mapError(
          ({ message }) => new MentionTargetsUnavailableError({ message }),
        ),
      );

    return users.flatMap((user): Mention[] => {
      const handle = user.userName?.toLowerCase();
      return handle && handles.includes(handle)
        ? [{ handle, userId: user.id }]
        : [];
    });
  });
