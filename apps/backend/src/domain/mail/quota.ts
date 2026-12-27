import type { 送信の要求の種類 } from "./sender";

const 同じ組の上限 = 5;
const 同じ宛先の上限 = 20;
const 招待を止める1日の送信数 = 80;

export const 送信の要求を数える時間 = 60 * 60 * 1000;

export const 送信の要求として数える種類: readonly 送信の要求の種類[] = [
  "invitation",
  "sign-in",
  "change-email",
  "email-changed",
];

export const 上限で断る要求か = (kind: 送信の要求の種類): boolean =>
  kind !== "email-changed";

export const 送信の要求を受けてよいか = ({
  同じ組,
  同じ宛先,
}: {
  readonly 同じ組: number;
  readonly 同じ宛先: number;
}): boolean => 同じ組 < 同じ組の上限 && 同じ宛先 < 同じ宛先の上限;

export const 招待を送ってよいか = ({
  今日送った数,
}: {
  readonly 今日送った数: number;
}): boolean => 今日送った数 < 招待を止める1日の送信数;

export const 今日の始まり = (now: Date): Date =>
  new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
