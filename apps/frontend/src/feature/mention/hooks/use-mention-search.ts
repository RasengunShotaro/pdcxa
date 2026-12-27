"use client";

import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { useSearchUsers } from "@/schema/api";
import type { SearchUsers200Item } from "@/schema/models";
import type { MentionCandidate } from "../types";
import { type 候補の表示, 候補の表示を決める } from "../utils/mention-view";
import { 最初に出す候補を選ぶ } from "../utils/suggested-candidates";

const 検索を待つ時間 = 150;
const 読み込み中を出すまでの時間 = 200;

const 検索結果を候補にする = (found: SearchUsers200Item): MentionCandidate => ({
  id: found.id,
  userFullName: `${found.firstName ?? ""} ${found.lastName ?? ""}`.trim(),
  userName: found.userName,
  imageUrl: found.imageUrl,
});

interface UseMentionSearchParams {
  query: string;
  mentionSession: number;
  suggestedUsers: MentionCandidate[];
}

interface MentionSearch {
  view: 候補の表示;
  isSettled: boolean;
  retry: () => void;
}

export const useMentionSearch = ({
  query,
  mentionSession,
  suggestedUsers,
}: UseMentionSearchParams): MentionSearch => {
  const { user } = useCurrentUser();
  const debouncedQuery = useDebouncedValue({
    value: query,
    delayMs: 検索を待つ時間,
  });

  const search = useSearchUsers(
    { q: debouncedQuery },
    {
      query: {
        enabled: query !== "" && debouncedQuery !== "",
        placeholderData: (previousData, previousQuery) =>
          previousQuery?.meta?.mentionSession === mentionSession
            ? previousData
            : undefined,
        meta: { mentionSession },
        staleTime: 60_000,
        retry: false,
      },
    },
  );

  const results =
    search.data?.status === 200
      ? search.data.data.map(検索結果を候補にする)
      : null;
  const isSettled =
    debouncedQuery === query && !search.isPending && !search.isPlaceholderData;
  const isWaiting = query !== "" && !isSettled && !results?.length;
  const waitedLong = useDebouncedValue({
    value: isWaiting,
    delayMs: 読み込み中を出すまでの時間,
  });
  const isRetrying = search.isPending && search.errorUpdateCount > 0;

  return {
    view: 候補の表示を決める({
      query,
      suggestions: 最初に出す候補を選ぶ({
        users: suggestedUsers,
        自分のID: user?.id,
      }),
      results,
      isSettled,
      isError: search.isError,
      isSlow: isWaiting && (waitedLong || isRetrying),
    }),
    isSettled,
    retry: () => {
      search.refetch();
    },
  };
};
