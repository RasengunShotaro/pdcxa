const 先頭から同じ長さ = ({ a, b }: { a: string; b: string }): number => {
  const shorter = Math.min(a.length, b.length);
  for (let index = 0; index < shorter; index += 1) {
    if (a[index] !== b[index]) {
      return index;
    }
  }
  return shorter;
};

const 末尾から同じ長さ = ({ a, b }: { a: string; b: string }): number => {
  const shorter = Math.min(a.length, b.length);
  for (let count = 0; count < shorter; count += 1) {
    if (a[a.length - 1 - count] !== b[b.length - 1 - count]) {
      return count;
    }
  }
  return shorter;
};

export const 編集後の位置を求める = ({
  before,
  after,
  position,
}: {
  before: string;
  after: string;
  position: number;
}): number | null => {
  if (position >= before.length) {
    return null;
  }
  const 前の共通部分 = 先頭から同じ長さ({ a: before, b: after });
  if (position < 前の共通部分) {
    return position;
  }
  const 後ろの共通部分 = 末尾から同じ長さ({
    a: before.slice(前の共通部分),
    b: after.slice(前の共通部分),
  });
  return position >= before.length - 後ろの共通部分
    ? position + after.length - before.length
    : null;
};
