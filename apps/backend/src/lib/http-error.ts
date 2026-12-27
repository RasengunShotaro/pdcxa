import { HTTPException } from "hono/http-exception";
import { 秘密を伏せた記録 } from "#/infrastructure/auth/auth-log";

export const 予期しないエラーメッセージ = "予期しないエラーが発生しました";

export const 境界エラーレスポンス = (error: unknown): Response => {
  if (error instanceof HTTPException) {
    return error.getResponse();
  }
  console.error(
    秘密を伏せた記録({ message: "要求の処理に失敗した", details: [error] }),
  );
  return new Response(予期しないエラーメッセージ, {
    status: 500,
    headers: { "content-type": "text/plain; charset=UTF-8" },
  });
};
