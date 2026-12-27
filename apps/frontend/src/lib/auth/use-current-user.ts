"use client";

import { useFetchMe } from "@/schema/api";
import { MOCK_USER } from "./mock-user";
import { AUTH_MOCKING } from "./mocking";
import type { AuthUser } from "./types";

interface CurrentUser {
  user: AuthUser | null;
}

const useMockCurrentUser = (): CurrentUser => ({ user: MOCK_USER });

const useConnectedCurrentUser = (): CurrentUser => {
  const { data } = useFetchMe();
  return { user: data?.status === 200 ? data.data : null };
};

export const useCurrentUser: () => CurrentUser = AUTH_MOCKING
  ? useMockCurrentUser
  : useConnectedCurrentUser;
