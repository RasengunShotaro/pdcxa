import type { QueryKey } from "@tanstack/react-query";
import {
  pdRootQueryKey,
  weeklyStatsQueryKey,
} from "@/feature/pd/api/query-keys";
import {
  getFetchMeQueryKey,
  getFetchNotificationsQueryKey,
  getFetchRePdsQueryKey,
  getSearchUsersQueryKey,
} from "@/schema/api";

export const userDisplayQueryKeys = (): readonly QueryKey[] => [
  getFetchMeQueryKey(),
  pdRootQueryKey(),
  getFetchRePdsQueryKey(),
  weeklyStatsQueryKey(),
  getFetchNotificationsQueryKey(),
  getSearchUsersQueryKey(),
];
