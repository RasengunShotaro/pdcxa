import { 招待を送ってよいか } from "../mail/quota";

const 同じ宛先の1日の上限 = 3;
const 窓口の1日の上限 = 20;

export const 窓口の通知を送ってよいか = ({
  同じ宛先,
  今日の窓口,
  今日送った数,
}: {
  readonly 同じ宛先: number;
  readonly 今日の窓口: number;
  readonly 今日送った数: number;
}): boolean =>
  同じ宛先 < 同じ宛先の1日の上限 &&
  今日の窓口 < 窓口の1日の上限 &&
  招待を送ってよいか({ 今日送った数 });

export const 今日の始まり = (now: Date): Date =>
  new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
