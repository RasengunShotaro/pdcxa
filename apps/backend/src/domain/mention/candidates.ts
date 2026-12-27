import type { UserDetail } from "#/domain/user/service";

const 候補の上限 = 6;

export type メンション候補 = UserDetail & { readonly userName: string };

const 表記の違いをそろえる = (text: string): string =>
  text.normalize("NFKC").toLowerCase();

const IDを設定しているか = (user: UserDetail): user is メンション候補 =>
  Boolean(user.userName);

type 一致の強さ = 0 | 1 | 2;

const 一致の強さを調べる = (params: {
  readonly user: メンション候補;
  readonly query: string;
}): 一致の強さ | null => {
  const { user, query } = params;
  const userName = 表記の違いをそろえる(user.userName);
  const firstName = 表記の違いをそろえる(user.firstName ?? "");
  const lastName = 表記の違いをそろえる(user.lastName ?? "");
  const 名前の書き方 = [`${lastName}${firstName}`, `${firstName}${lastName}`];

  if (userName.startsWith(query)) {
    return 0;
  }
  if (名前の書き方.some((name) => name.startsWith(query))) {
    return 1;
  }
  return [userName, ...名前の書き方].some((text) => text.includes(query))
    ? 2
    : null;
};

export const メンション候補を選ぶ = (params: {
  readonly users: readonly UserDetail[];
  readonly query: string;
  readonly 自分のID: string;
}): メンション候補[] => {
  const query = 表記の違いをそろえる(params.query);

  return params.users
    .filter(IDを設定しているか)
    .filter((user) => user.id !== params.自分のID)
    .flatMap((user) => {
      const 強さ = 一致の強さを調べる({ user, query });
      return 強さ === null ? [] : [{ user, 強さ }];
    })
    .sort((a, b) => a.強さ - b.強さ)
    .slice(0, 候補の上限)
    .map(({ user }) => user);
};
