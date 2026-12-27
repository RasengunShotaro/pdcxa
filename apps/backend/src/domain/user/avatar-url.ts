export const アイコンのURLを作る = (key: string | null): string | null =>
  key === null ? null : `/api/avatar/${key}`;
