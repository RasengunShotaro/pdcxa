import { DatabaseError, StorageError } from "../domain/errors";
import { 秘密を伏せる } from "../domain/redaction";

const たどる深さの上限 = 5;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const stringProp = (error: unknown, key: string): string | undefined => {
  if (!isRecord(error)) {
    return undefined;
  }
  const value = error[key];
  return typeof value === "string" ? value : undefined;
};

const 原因をたどる = ({
  error,
  残り,
}: {
  readonly error: unknown;
  readonly 残り: number;
}): readonly unknown[] =>
  isRecord(error) && 残り > 0
    ? [error, ...原因をたどる({ error: error.cause, 残り: 残り - 1 })]
    : [];

export const toDatabaseError = (error: unknown): DatabaseError => {
  const 元の失敗 = 原因をたどる({ error, 残り: たどる深さの上限 }).find(
    (cause) => stringProp(cause, "code") !== undefined,
  );
  const code = stringProp(元の失敗, "code");
  const message = 秘密を伏せる(messageOf(error));
  return new DatabaseError({
    message: code === undefined ? message : `${message} (code: ${code})`,
    code,
    constraint:
      stringProp(元の失敗, "constraint") ??
      stringProp(元の失敗, "constraint_name"),
  });
};

export const toStorageError = (error: unknown): StorageError =>
  new StorageError({ message: messageOf(error) });
