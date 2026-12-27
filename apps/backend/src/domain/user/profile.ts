import { Result } from "effect";
import { InvalidProfileError } from "../errors";

export type Profile = {
  readonly displayName: string;
  readonly userName: string;
};

const 表示名の最大の長さ = 30;
const ユーザー名の規則 = /^[A-Za-z0-9_-]{4,64}$/;

export const 表示名を検査する = (
  displayName: string,
): Result.Result<string, InvalidProfileError> => {
  const 空白を除いた表示名 = displayName.trim();
  return 空白を除いた表示名.length >= 1 &&
    空白を除いた表示名.length <= 表示名の最大の長さ
    ? Result.succeed(空白を除いた表示名)
    : Result.fail(new InvalidProfileError({ field: "displayName" }));
};

export const ユーザー名を検査する = (
  userName: string,
): Result.Result<string, InvalidProfileError> =>
  ユーザー名の規則.test(userName)
    ? Result.succeed(userName)
    : Result.fail(new InvalidProfileError({ field: "userName" }));

export const プロフィールを検査する = ({
  displayName,
  userName,
}: Profile): Result.Result<Profile, InvalidProfileError> =>
  Result.all({
    displayName: 表示名を検査する(displayName),
    userName: ユーザー名を検査する(userName),
  });
