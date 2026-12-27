import { AsyncLocalStorage } from "node:async_hooks";

export type 応答の後に行う = (処理: Promise<unknown>) => void;

type 応答の後の受け口 = {
  渡す: 応答の後に行う;
  要求の中で行う: <T>(params: {
    応答の後に行う: 応答の後に行う;
    処理: () => Promise<T>;
  }) => Promise<T>;
};

export const 応答の後の受け口を作る = (): 応答の後の受け口 => {
  const 要求ごとの渡し先 = new AsyncLocalStorage<応答の後に行う>();
  return {
    渡す: (処理) => 要求ごとの渡し先.getStore()?.(処理),
    要求の中で行う: ({ 応答の後に行う, 処理 }) =>
      要求ごとの渡し先.run(応答の後に行う, 処理),
  };
};
