"use client";

import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { fetchMe, getFetchMeQueryKey } from "@/schema/api";
import { MOCK_USER_ID } from "./mock-user";
import { AUTH_MOCKING } from "./mocking";
import type { FetchUser } from "./signed-in-user-watch";

const mockFetchUser: FetchUser = async () => ({
  id: MOCK_USER_ID,
  show: () => undefined,
});

type FetchMe = typeof fetchMe;

interface CreateFetchLatestUserInput {
  readonly queryClient: QueryClient;
  readonly fetchMe: FetchMe;
}

export const createFetchLatestUser =
  ({ queryClient, fetchMe }: CreateFetchLatestUserInput): FetchUser =>
  async () => {
    const queryKey = getFetchMeQueryKey();
    const countUpdates = () =>
      queryClient.getQueryState(queryKey)?.dataUpdateCount ?? 0;
    const updatesBefore = countUpdates();
    const response = await fetchMe();
    if (response.status !== 200) {
      return null;
    }
    return {
      id: response.data.id,
      show: () => {
        const isOutdated =
          countUpdates() !== updatesBefore ||
          queryClient.isFetching({ queryKey }) > 0;
        if (!isOutdated) {
          queryClient.setQueryData(queryKey, response);
        }
      },
    };
  };

export const useFetchLatestUser = (): FetchUser => {
  const queryClient = useQueryClient();
  return AUTH_MOCKING
    ? mockFetchUser
    : createFetchLatestUser({ queryClient, fetchMe });
};
