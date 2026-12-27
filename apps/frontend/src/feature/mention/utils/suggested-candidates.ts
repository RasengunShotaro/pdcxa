import type { MentionCandidate } from "../types";

const 候補の上限 = 6;

export const 最初に出す候補を選ぶ = ({
  users,
  自分のID,
}: {
  users: MentionCandidate[];
  自分のID: string | undefined;
}): MentionCandidate[] => {
  const 出せる人 = users.filter(
    ({ id, userName }) => userName !== "" && id !== 自分のID,
  );
  return [...new Map(出せる人.map((user) => [user.id, user])).values()].slice(
    0,
    候補の上限,
  );
};

export const PDに関わる人を新しい順に並べる = ({
  投稿者,
  rePds,
}: {
  投稿者: MentionCandidate;
  rePds: { createdAt: string; userDetail: MentionCandidate }[];
}): MentionCandidate[] => [
  投稿者,
  ...[...rePds]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .map(({ userDetail }) => userDetail),
];
