import { getApiErrorStatus } from "../api-error";
import type { AuthUser } from "./types";

export type CurrentUserState =
  | { readonly status: "loading" | "failed"; readonly user: null }
  | { readonly status: "ready"; readonly user: AuthUser };

interface 自分の情報の状態を決めるInput {
  readonly user: AuthUser | null;
  readonly error: unknown;
}

interface 自分の情報を取り直すかInput {
  readonly failureCount: number;
  readonly error: unknown;
}

const SESSION_EXPIRED_STATUS = 401;
const RETRY_LIMIT = 2;

export const 自分の情報の状態を決める = ({
  user,
  error,
}: 自分の情報の状態を決めるInput): CurrentUserState => {
  if (user) {
    return { status: "ready", user };
  }
  const isWaiting =
    error === null || getApiErrorStatus(error) === SESSION_EXPIRED_STATUS;
  return { status: isWaiting ? "loading" : "failed", user: null };
};

export const 自分の情報を取り直すか = ({
  failureCount,
  error,
}: 自分の情報を取り直すかInput): boolean => {
  const status = getApiErrorStatus(error);
  return failureCount < RETRY_LIMIT && (status === null || status >= 500);
};
