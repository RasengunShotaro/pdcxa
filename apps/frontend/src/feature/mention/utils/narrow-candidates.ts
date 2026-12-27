import type { MentionCandidate } from "../types";

const 表記の違いをそろえる = (text: string): string =>
  text.normalize("NFKC").toLowerCase();

export const 今の入力に合う人に絞る = ({
  candidates,
  query,
}: {
  candidates: MentionCandidate[];
  query: string;
}): MentionCandidate[] => {
  const 検索語 = 表記の違いをそろえる(query);

  return candidates.filter(({ userName, userFullName }) => {
    const 名前 = 表記の違いをそろえる(userFullName).split(/\s+/);
    return [
      userName.toLowerCase(),
      名前.join(""),
      名前.toReversed().join(""),
    ].some((text) => text.includes(検索語));
  });
};
