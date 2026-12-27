import { Effect } from "effect";
import { AuthContext } from "#/domain/auth/principal";
import { アイコンのURLを作る } from "#/domain/user/avatar-url";
import {
  UserRepository,
  type 登録された利用者,
} from "#/domain/user/repository";

export type 自分の情報 = Omit<登録された利用者, "imageKey"> & {
  readonly imageUrl: string | null;
};

export const 自分の情報にする = ({
  imageKey,
  ...利用者
}: 登録された利用者): 自分の情報 => ({
  ...利用者,
  imageUrl: アイコンのURLを作る(imageKey),
});

export const 自分の情報を取得する = () =>
  Effect.gen(function* () {
    const repo = yield* UserRepository;
    const { userId } = yield* AuthContext;
    return 自分の情報にする(yield* repo.利用者を取得する(userId));
  });
