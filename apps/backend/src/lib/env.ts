export const 環境変数を読む = (
  name: "APP_URL" | "BETTER_AUTH_SECRET",
): string => {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} が設定されていない`);
  }
  return value;
};
