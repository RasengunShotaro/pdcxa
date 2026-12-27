const RESEND_WAIT_MS = 30_000;

export type 再確認の結果 = "done" | "cancelled" | "different-user";

export type 中断した再確認 = Exclude<再確認の結果, "done">;

export interface 再確認つきの操作<T> {
  readonly 操作: () => Promise<T>;
  readonly 再確認が要るか: (result: T) => boolean;
}

interface 再確認してから実行するInput<T> extends 再確認つきの操作<T> {
  readonly 再確認する: () => Promise<再確認の結果>;
}

export const 再確認してから実行する = async <T>({
  操作,
  再確認が要るか,
  再確認する,
}: 再確認してから実行するInput<T>): Promise<T | 中断した再確認> => {
  const first = await 操作();
  if (!再確認が要るか(first)) {
    return first;
  }
  const outcome = await 再確認する();
  return outcome === "done" ? 操作() : outcome;
};

type 操作の結果<Reason extends string> =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: Reason };

interface 再確認を挟むInput<Reason extends string> {
  readonly run: <T>(input: 再確認つきの操作<T>) => Promise<T | 中断した再確認>;
  readonly 操作: () => Promise<操作の結果<Reason>>;
}

export const 再確認を挟む = async <Reason extends string>({
  run,
  操作,
}: 再確認を挟むInput<Reason>): Promise<
  操作の結果<Reason | "reverificationStopped">
> => {
  const result = await run({
    操作,
    再確認が要るか: (value) => !value.ok && value.reason === "notFresh",
  });
  return typeof result === "string"
    ? { ok: false, reason: "reverificationStopped" }
    : result;
};

export type 再確認した人 = "same" | "different" | "unknown";

interface 再確認した人を見分けるInput {
  readonly 操作を始めた人のID: string;
  readonly 再確認した人のID: string | null;
}

export const 再確認した人を見分ける = ({
  操作を始めた人のID,
  再確認した人のID,
}: 再確認した人を見分けるInput): 再確認した人 => {
  if (再確認した人のID === null) {
    return "unknown";
  }
  return 再確認した人のID === 操作を始めた人のID ? "same" : "different";
};

interface 再送までの残り秒数Input {
  readonly 送った時刻: number;
  readonly 今: number;
}

export const 再送までの残り秒数 = ({
  送った時刻,
  今,
}: 再送までの残り秒数Input): number =>
  Math.max(0, Math.ceil((送った時刻 + RESEND_WAIT_MS - 今) / 1000));
