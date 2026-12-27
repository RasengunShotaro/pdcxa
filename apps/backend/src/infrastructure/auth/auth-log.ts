const たどる深さの上限 = 5;

export const 秘密を伏せる = (text: string): string =>
  // drizzle の失敗の文は「params:」の後に、渡した値をそのまま並べる
  text
    .split("\nparams:")[0]
    .replace(/[^\s"'<>()=,:;]+@[^\s"'<>()=,:;]+/g, "[伏せた値]")
    .replace(/[A-Za-z0-9_-]{32,}/g, "[伏せた値]")
    .replace(/(?<!\d)\d{6}(?!\d)/g, "[伏せた値]");

const 失敗をたどる = ({
  error,
  残り,
}: {
  error: Error;
  残り: number;
}): string[] => {
  const code: unknown = Reflect.get(error, "code");
  const 種類 = typeof code === "string" ? `${error.name} ${code}` : error.name;
  const 続き =
    error.cause instanceof Error && 残り > 1
      ? 失敗をたどる({ error: error.cause, 残り: 残り - 1 })
      : [];
  return [`${種類}: ${秘密を伏せる(error.message)}`, ...続き];
};

export const 秘密を伏せた記録 = ({
  message,
  details = [],
}: {
  message: string;
  details?: readonly unknown[];
}): string =>
  [
    秘密を伏せる(message),
    ...details.flatMap((detail) => {
      if (detail instanceof Error) {
        return 失敗をたどる({ error: detail, 残り: たどる深さの上限 });
      }
      return [typeof detail === "string" ? 秘密を伏せる(detail) : "[省略]"];
    }),
  ].join(" | ");
