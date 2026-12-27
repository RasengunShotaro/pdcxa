"use client";

import { useFetchMe } from "@/schema/api";
import {
  type CurrentUserState,
  自分の情報の状態を決める,
  自分の情報を取り直すか,
} from "./current-user-state";
import { MOCK_USER } from "./mock-user";
import { AUTH_MOCKING } from "./mocking";
import type { AuthUser } from "./types";

interface CurrentUserQuery {
  readonly state: CurrentUserState;
  readonly retry: () => void;
}

const useMockCurrentUserState = (): CurrentUserQuery => ({
  state: { status: "ready", user: MOCK_USER },
  retry: () => undefined,
});

const useConnectedCurrentUserState = (): CurrentUserQuery => {
  const { data, error, refetch } = useFetchMe({
    query: {
      retry: (failureCount, failure) =>
        自分の情報を取り直すか({ failureCount, error: failure }),
    },
  });
  return {
    state: 自分の情報の状態を決める({
      user: data?.status === 200 ? data.data : null,
      error,
    }),
    retry: () => void refetch(),
  };
};

export const useCurrentUserState: () => CurrentUserQuery = AUTH_MOCKING
  ? useMockCurrentUserState
  : useConnectedCurrentUserState;

export const useCurrentUser = (): { user: AuthUser | null } => {
  const { state } = useCurrentUserState();
  return { user: state.user };
};
