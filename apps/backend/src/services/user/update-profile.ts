import { Effect } from "effect";
import { AuthContext } from "#/domain/auth/principal";
import { ユーザー名を検査する, 表示名を検査する } from "#/domain/user/profile";
import {
  UserRepository,
  type プロフィールの変更,
} from "#/domain/user/repository";
import { 自分の情報にする } from "./fetch-me";

export const プロフィールを更新する = ({
  displayName,
  userName,
}: プロフィールの変更) =>
  Effect.gen(function* () {
    const repo = yield* UserRepository;
    const { userId } = yield* AuthContext;
    const 変更: プロフィールの変更 = {
      ...(displayName !== undefined && {
        displayName: yield* Effect.fromResult(表示名を検査する(displayName)),
      }),
      ...(userName !== undefined && {
        userName: yield* Effect.fromResult(ユーザー名を検査する(userName)),
      }),
    };

    return 自分の情報にする(
      yield* repo.プロフィールを変更する({ userId, 変更 }),
    );
  });
