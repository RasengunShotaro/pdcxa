import { Result } from "effect";
import { InvalidProfileError } from "../errors";

export type Profile = {
  readonly displayName: string;
  readonly userName: string;
};

const 表示名の最大の長さ = 30;
const ユーザー名の規則 = /^[A-Za-z0-9_-]{4,64}$/;

const 取り除く文字 = /[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu;
const 見える文字 = /[^\s\p{Cf}\p{Default_Ignorable_Code_Point}\u2800]/u;

const 表示名を整える = (displayName: string): string => {
  const 整えた表示名 = displayName.replace(取り除く文字, "").trim();
  return 見える文字.test(整えた表示名) ? 整えた表示名 : "";
};

export const 表示名を検査する = (
  displayName: string,
): Result.Result<string, InvalidProfileError> => {
  const 整えた表示名 = 表示名を整える(displayName);
  return 整えた表示名.length >= 1 && 整えた表示名.length <= 表示名の最大の長さ
    ? Result.succeed(整えた表示名)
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
