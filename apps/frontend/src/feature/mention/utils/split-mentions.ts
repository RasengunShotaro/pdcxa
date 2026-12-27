import type { Mention } from "@/feature/pd/types";

export type 本文の断片 =
  | { kind: "text"; text: string; start: number }
  | { kind: "mention"; userName: string; start: number };

const メンションの形 = /https?:\/\/\S+|(?<![A-Za-z0-9_@/])@([A-Za-z0-9_-]+)/gi;

export const 本文をメンションで分ける = ({
  content,
  mentions,
}: {
  content: string;
  mentions: Mention[];
}): 本文の断片[] => {
  const 今のID = new Map(
    mentions.map(({ handle, userName }) => [handle, userName]),
  );
  const 宛先のある箇所 = [...content.matchAll(メンションの形)].flatMap(
    ({ 0: matched, 1: handle, index }) => {
      const userName = handle ? 今のID.get(handle.toLowerCase()) : undefined;
      return userName
        ? [{ userName, start: index, end: index + matched.length }]
        : [];
    },
  );

  const 断片 = 宛先のある箇所.flatMap(
    ({ userName, start }, 番目): 本文の断片[] => {
      const 直前の終わり = 宛先のある箇所[番目 - 1]?.end ?? 0;
      return [
        {
          kind: "text",
          text: content.slice(直前の終わり, start),
          start: 直前の終わり,
        },
        { kind: "mention", userName, start },
      ];
    },
  );
  const 最後の終わり = 宛先のある箇所.at(-1)?.end ?? 0;
  const 残り: 本文の断片 = {
    kind: "text",
    text: content.slice(最後の終わり),
    start: 最後の終わり,
  };

  return [...断片, 残り].filter(
    (一片) => 一片.kind === "mention" || 一片.text !== "",
  );
};
