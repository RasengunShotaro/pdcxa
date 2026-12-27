export interface 入力中のメンション {
  start: number;
  query: string;
}

const 入力中のメンションの形 = /(?<![A-Za-z0-9_@＠/])[@＠]([^\s@＠]{0,30})$/u;
const URLの途中 = /https?:\/\/\S*$/i;

export const 入力中のメンションを見つける = ({
  text,
  caret,
}: {
  text: string;
  caret: number;
}): 入力中のメンション | null => {
  const before = text.slice(0, caret);
  const match = 入力中のメンションの形.exec(before);
  if (!match || URLの途中.test(before)) {
    return null;
  }
  return { start: match.index, query: match[1] ?? "" };
};

export const メンションを差し込む = ({
  text,
  caret,
  start,
  userName,
}: {
  text: string;
  caret: number;
  start: number;
  userName: string;
}): { text: string; caret: number } => {
  const inserted = `${text.slice(0, start)}@${userName} `;
  const after = text
    .slice(caret)
    .replace(/^[A-Za-z0-9_-]*/, "")
    .replace(/^[ \u3000]/, "");

  return { text: `${inserted}${after}`, caret: inserted.length };
};
