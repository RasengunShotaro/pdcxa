interface 分かれた名前 {
  readonly firstName: string | null;
  readonly lastName: string | null;
}

export const 表示名にまとめる = ({
  firstName,
  lastName,
}: 分かれた名前): string | null =>
  [firstName, lastName]
    .map((name) => name?.trim() ?? "")
    .filter((name) => name !== "")
    .join(" ") || null;
