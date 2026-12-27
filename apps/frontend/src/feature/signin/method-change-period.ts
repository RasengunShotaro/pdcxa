const 知らせを終える時刻 = new Date("2027-01-31T00:00:00+09:00");

export const ログイン方法の変更を知らせる期間か = (now: Date): boolean =>
  now < 知らせを終える時刻;
