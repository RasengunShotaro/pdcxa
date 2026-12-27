export type Mention = {
  readonly handle: string;
  readonly userId: string;
};

const メンションの形 = /https?:\/\/\S+|(?<![A-Za-z0-9_@/])@([A-Za-z0-9_-]+)/gi;

export const 本文からメンションのIDを取り出す = (content: string): string[] => {
  const handles = [...content.matchAll(メンションの形)].flatMap(([, handle]) =>
    handle ? [handle.toLowerCase()] : [],
  );
  return [...new Set(handles)];
};

export const 本文のメンションを置き換える = ({
  content,
  置き換え先,
}: {
  readonly content: string;
  readonly 置き換え先: (handle: string) => string | undefined;
}): string =>
  content.replace(メンションの形, (matched: string, handle?: string) => {
    const 今のID = handle ? 置き換え先(handle.toLowerCase()) : undefined;
    return 今のID ? `@${今のID}` : matched;
  });
