"use client";

import { MOCK_USER_ID } from "@/lib/auth/mock-user";
import { AUTH_MOCKING } from "@/lib/auth/mocking";
import {
  type FetchSignedInUserId,
  fetchSignedInUserId,
} from "@/lib/auth/signed-in-user-id";

export type { FetchSignedInUserId };

const mockFetchSignedInUserId: FetchSignedInUserId = async () => MOCK_USER_ID;

export const useSignedInUserId = (): {
  fetchSignedInUserId: FetchSignedInUserId;
} => ({
  fetchSignedInUserId: AUTH_MOCKING
    ? mockFetchSignedInUserId
    : fetchSignedInUserId,
});
