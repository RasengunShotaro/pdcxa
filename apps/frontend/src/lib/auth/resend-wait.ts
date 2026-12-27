const 再送を待つ秒数 = 30;

interface 送った時刻と今 {
  readonly sentAt: number;
  readonly now: number;
}

export const 再送までの残り秒数を求める = ({
  sentAt,
  now,
}: 送った時刻と今): number =>
  Math.min(
    再送を待つ秒数,
    Math.max(0, Math.ceil(再送を待つ秒数 - (now - sentAt) / 1000)),
  );
