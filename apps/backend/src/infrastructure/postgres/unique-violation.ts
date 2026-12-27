export const メールアドレスの一意制約 = "users_email_unique";
export const ユーザー名の一意制約 = "users_user_name_lower_idx";

const 一意制約の違反 = "23505";
const たどる深さの上限 = 5;

const 文字の値 = ({
  error,
  key,
}: {
  error: object;
  key: string;
}): string | null => {
  const value: unknown = Reflect.get(error, key);
  return typeof value === "string" ? value : null;
};

const たどって探す = ({
  error,
  残り,
}: {
  error: unknown;
  残り: number;
}): string | null => {
  if (typeof error !== "object" || error === null || 残り === 0) {
    return null;
  }
  if (文字の値({ error, key: "code" }) === 一意制約の違反) {
    return (
      文字の値({ error, key: "constraint" }) ??
      文字の値({ error, key: "constraint_name" })
    );
  }
  return たどって探す({
    error: Reflect.get(error, "cause"),
    残り: 残り - 1,
  });
};

export const 重複した制約の名前 = (error: unknown): string | null =>
  たどって探す({ error, 残り: たどる深さの上限 });
