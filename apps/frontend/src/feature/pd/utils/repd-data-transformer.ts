import type { RawRePd, RePd, UserDetail } from "../types/pd";
import {
  いいねユーザーの名前リストを作成する,
  いいねユーザーの詳細リストを作成する,
  ユーザーのフルネームをフォーマットする,
  ユーザー詳細情報のMapを作成する,
  宛先に今のIDを付ける,
} from "./pd-data-transformer";

export const RePdのユーザーIDリストを抽出する = (
  rePds: RawRePd[],
): string[] => {
  const allUserIds = rePds.flatMap((rePd) => [
    rePd.userId,
    ...rePd.likes.map((like) => like.userId),
    ...rePd.mentions.map((mention) => mention.userId),
  ]);
  return [...new Set(allUserIds)];
};

export const RePdを詳細化する = (
  rawRePds: RawRePd[],
  userDetails: UserDetail[],
): RePd[] => {
  const userDetailsMap = ユーザー詳細情報のMapを作成する(userDetails);
  return rawRePds.map((rePd) => {
    const userDetail = userDetailsMap.get(rePd.userId);
    const userFullName = ユーザーのフルネームをフォーマットする(userDetail);
    const likeUserNames = いいねユーザーの名前リストを作成する(
      rePd.likes,
      userDetailsMap,
    );
    const likeUsers = いいねユーザーの詳細リストを作成する(
      rePd.likes,
      userDetailsMap,
    );
    return {
      ...rePd,
      mentions: 宛先に今のIDを付ける({
        mentions: rePd.mentions,
        userDetailsMap,
      }),
      userDetail: {
        id: userDetail?.id ?? "",
        userFullName,
        imageUrl: userDetail?.imageUrl ?? "",
        userName: userDetail?.userName ?? "",
        badges: userDetail?.badges ?? [],
      },
      likeUserNames,
      likeUsers,
    };
  });
};
