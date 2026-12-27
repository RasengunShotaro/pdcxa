export const 秘密を伏せる = (text: string): string =>
  // drizzle の失敗の文は「params:」の後に、渡した値をそのまま並べる
  text
    .split("\nparams:")[0]
    .replace(/[^\s"'<>()=,:;]+@[^\s"'<>()=,:;]+/g, "[伏せた値]")
    .replace(/[A-Za-z0-9_-]{32,}/g, "[伏せた値]")
    .replace(/(?<!\d)\d{6}(?!\d)/g, "[伏せた値]");
