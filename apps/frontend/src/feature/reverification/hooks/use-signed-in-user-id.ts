"use client";

import { MOCK_USER_ID } from "@/lib/auth/mock-user";
import { AUTH_MOCKING } from "@/lib/auth/mocking";

export type FetchSignedInUserId = () => Promise<string | null>;

const mockFetchSignedInUserId: FetchSignedInUserId = async () => MOCK_USER_ID;

const disconnectedFetchSignedInUserId: FetchSignedInUserId = async () => null;

export const useSignedInUserId = (): {
  fetchSignedInUserId: FetchSignedInUserId;
} => ({
  fetchSignedInUserId: AUTH_MOCKING
    ? mockFetchSignedInUserId
    : disconnectedFetchSignedInUserId,
});
