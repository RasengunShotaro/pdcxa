import { 招待を送ってよいか, type 要求の上限 } from "../mail/quota";

const 窓口の1日の上限 = 20;

export const 窓口の要求の1日の上限: 要求の上限 = { 同じ組: 3, 同じ宛先: 3 };

export const 窓口の通知を送ってよいか = ({
  今日の窓口,
  今日送った数,
}: {
  readonly 今日の窓口: number;
  readonly 今日送った数: number;
}): boolean =>
  今日の窓口 < 窓口の1日の上限 && 招待を送ってよいか({ 今日送った数 });
