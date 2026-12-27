const 必要な環境変数 = [
  "APP_URL",
  "BETTER_AUTH_SECRET",
  "RESEND_API_KEY",
  "SUPPORT_NOTIFY_ADDRESS",
] as const;

type 環境変数名 = (typeof 必要な環境変数)[number];

const 値 = (name: 環境変数名): string | undefined =>
  process.env[name]?.trim() || undefined;

export const 環境変数がそろっているか確かめる = (): void => {
  const 足りない = 必要な環境変数.filter((name) => 値(name) === undefined);
  if (足りない.length > 0) {
    throw new Error(`${足りない.join("、")} が設定されていない`);
  }
};

export const 環境変数を読む = (name: 環境変数名): string => {
  const value = 値(name);
  if (value === undefined) {
    throw new Error(`${name} が設定されていない`);
  }
  return value;
};
