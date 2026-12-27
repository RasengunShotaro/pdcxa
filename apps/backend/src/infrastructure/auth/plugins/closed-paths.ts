import type { BetterAuthPlugin } from "better-auth";
import { 使う経路, 認証の入口 } from "../sensitive-paths";

const 使う経路か = (request: Request): boolean => {
  const { pathname } = new URL(request.url);
  return (
    pathname.startsWith(`${認証の入口}/`) &&
    使う経路.includes(pathname.slice(認証の入口.length))
  );
};

// disabledPaths は文字どおりの一致なので、/callback/:id のような経路を閉じられない
export const 使う経路だけを通す = () =>
  ({
    id: "closed-paths",
    onRequest: async (request) =>
      使う経路か(request)
        ? undefined
        : { response: new Response("Not Found", { status: 404 }) },
  }) satisfies BetterAuthPlugin;
