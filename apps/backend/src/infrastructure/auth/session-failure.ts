import { AsyncLocalStorage } from "node:async_hooks";
import type { drizzleAdapter } from "@better-auth/drizzle-adapter";

type アダプター = ReturnType<typeof drizzleAdapter>;
type 実装 = ReturnType<アダプター>;

// Better Auth はセッションの読み書きの失敗を握りつぶし、未ログインと同じ 401 にする
export const セッションの失敗を見張る = (): {
  見張る: (アダプターを作る: アダプター) => アダプター;
  失敗を未ログインにしない: (
    処理: () => Promise<Response>,
  ) => Promise<Response>;
} => {
  const 要求ごとの失敗 = new AsyncLocalStorage<{ error: unknown }[]>();

  const 失敗を残す =
    (model: string) =>
    (error: unknown): never => {
      if (model === "session") {
        要求ごとの失敗.getStore()?.push({ error });
      }
      throw error;
    };

  return {
    見張る: (アダプターを作る) => (options) => {
      const adapter = アダプターを作る(options);
      return {
        ...adapter,
        findOne: <T>(params: Parameters<実装["findOne"]>[0]) =>
          adapter.findOne<T>(params).catch(失敗を残す(params.model)),
        update: <T>(params: Parameters<実装["update"]>[0]) =>
          adapter.update<T>(params).catch(失敗を残す(params.model)),
      };
    },

    失敗を未ログインにしない: async (処理) => {
      const 失敗: { error: unknown }[] = [];
      const response = await 要求ごとの失敗.run(失敗, 処理);
      return response.status === 401 && 失敗.length > 0
        ? new Response(null, { status: 500 })
        : response;
    },
  };
};
