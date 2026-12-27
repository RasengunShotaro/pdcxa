export type MyLike = "liked" | "notLiked" | "unknown";

interface 自分のいいねを調べるInput {
  readonly likes: readonly { readonly userId: string }[];
  readonly userId: string | null;
}

interface いいねボタンの名前を決めるInput {
  readonly likeCount: number;
  readonly myLike: MyLike;
}

const MY_LIKE_LABEL: Readonly<Record<MyLike, string>> = {
  liked: "いいね済み",
  notLiked: "未いいね",
  unknown: "いいね済みかどうかを確認できていません",
};

export const 自分のいいねを調べる = ({
  likes,
  userId,
}: 自分のいいねを調べるInput): MyLike => {
  if (userId === null) {
    return "unknown";
  }
  return likes.some((like) => like.userId === userId) ? "liked" : "notLiked";
};

export const いいねボタンの名前を決める = ({
  likeCount,
  myLike,
}: いいねボタンの名前を決めるInput): string =>
  `${likeCount}件のいいね、${MY_LIKE_LABEL[myLike]}`;
