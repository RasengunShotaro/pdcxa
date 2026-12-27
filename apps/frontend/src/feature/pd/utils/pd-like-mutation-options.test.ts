import {
  type InfiniteData,
  InfiniteQueryObserver,
  MutationObserver,
  QueryClient,
} from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { pdDetailQueryKey } from "../api/query-keys";
import type { LikeUser, Pd } from "../types";
import { createPdLikeMutationOptions } from "./pd-like-mutation-options";

const mutateControl = vi.hoisted(() => ({ shouldFail: false }));

vi.mock("@/feature/pd/api/pd/mutate-pd-like", () => ({
  mutatePdLike: async () => {
    if (mutateControl.shouldFail) throw new Error("いいねに失敗");
  },
}));
vi.mock("@/utils/legacy-delay", () => ({ legacyDelay: async () => undefined }));
vi.mock("sonner", () => ({ toast: { warning: () => undefined } }));

type InfinitePds = { items: Pd[]; nextCursor?: string };

const aPd = (id: string, overrides: Partial<Pd> = {}): Pd => ({
  id,
  content: `本文 ${id}`,
  createdAt: "2026-06-24T00:00:00.000Z",
  userId: "author",
  likeCount: 0,
  replyCount: 0,
  likes: [],
  mentions: [],
  isMyPd: false,
  isBookmarked: false,
  imageFileName: null,
  quotedPd: null,
  quoteCount: 0,
  userDetail: {
    id: "author",
    userFullName: "投稿者",
    imageUrl: "",
    userName: "author",
    badges: [],
  },
  likeUserNames: [],
  likeUsers: [],
  ...overrides,
});

const me: LikeUser = {
  userId: "me",
  userFullName: "自分",
  imageUrl: "",
  userName: "",
};

const PAGE_SIZE = 3;
const ALL_PDS: Pd[] = Array.from({ length: 9 }, (_, i) => aPd(`pd-${i}`));
const queryKey = pdDetailQueryKey();

const makeFetchThatCollapsesPagesOnRefetch = () => {
  let pageOneFetches = 0;
  const fetchCalls: Array<string | undefined> = [];

  const fetchPage = async (cursor?: string): Promise<InfinitePds> => {
    fetchCalls.push(cursor);
    if (cursor === undefined) {
      pageOneFetches += 1;
      const items = ALL_PDS.slice(0, PAGE_SIZE);
      return {
        items,
        nextCursor: pageOneFetches >= 2 ? undefined : String(PAGE_SIZE),
      };
    }
    const start = Number(cursor);
    const items = ALL_PDS.slice(start, start + PAGE_SIZE);
    const nextStart = start + PAGE_SIZE;
    return {
      items,
      nextCursor: nextStart < ALL_PDS.length ? String(nextStart) : undefined,
    };
  };

  return { fetchPage, fetchCalls };
};

let queryClient: QueryClient;

beforeEach(() => {
  mutateControl.shouldFail = false;
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
});

afterEach(() => {
  queryClient.clear();
});

const currentData = () =>
  queryClient.getQueryData<InfiniteData<InfinitePds>>(queryKey);

const seedTwoLoadedPages = async (
  fetchPage: (cursor?: string) => Promise<InfinitePds>,
) => {
  const observer = new InfiniteQueryObserver<InfinitePds>(queryClient, {
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam as string | undefined),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
  const unsubscribe = observer.subscribe(() => {});
  await observer.refetch();
  await observer.fetchNextPage();
  return { observer, unsubscribe };
};

const likePd = async (pd: Pd) => {
  const mutation = new MutationObserver(
    queryClient,
    createPdLikeMutationOptions({
      pd,
      queryClient,
      myUserId: "me",
      myLikeUser: me,
    }),
  );
  await mutation.mutate();
};

const waitForQueriesIdle = () =>
  vi.waitFor(() => {
    if (queryClient.isFetching() > 0) {
      throw new Error("タイムラインの取得がまだ終わっていない");
    }
  });

describe("いいねと無限スクロールで蓄積したページ", () => {
  test("過去ページにいいねしても蓄積済みのページが維持される", async () => {
    const { fetchPage } = makeFetchThatCollapsesPagesOnRefetch();
    const { observer, unsubscribe } = await seedTwoLoadedPages(fetchPage);
    expect(currentData()?.pages).toHaveLength(2);

    const targetPd = currentData()?.pages[1].items[0] as Pd;
    await likePd(targetPd);
    await waitForQueriesIdle();

    expect(currentData()?.pages).toHaveLength(2);
    expect(observer.getCurrentResult().hasNextPage).toBe(true);

    unsubscribe();
  });

  test("いいねはタイムラインの再取得を起こさない", async () => {
    const { fetchPage, fetchCalls } = makeFetchThatCollapsesPagesOnRefetch();
    const { unsubscribe } = await seedTwoLoadedPages(fetchPage);
    const callsBeforeLike = fetchCalls.length;

    const targetPd = currentData()?.pages[0].items[0] as Pd;
    await likePd(targetPd);

    expect(fetchCalls).toHaveLength(callsBeforeLike);

    unsubscribe();
  });

  test("いいねした投稿には自分のいいねが楽観的に反映される", async () => {
    const { fetchPage } = makeFetchThatCollapsesPagesOnRefetch();
    const { unsubscribe } = await seedTwoLoadedPages(fetchPage);

    const targetPd = currentData()?.pages[0].items[0] as Pd;
    await likePd(targetPd);

    const updated = currentData()?.pages[0].items[0] as Pd;
    expect(updated.likes).toContainEqual({ userId: "me" });
    expect(updated.likeCount).toBe(1);

    unsubscribe();
  });
});

describe("PD 詳細画面で親 PD にいいねしたとき", () => {
  const detailKey = pdDetailQueryKey({ pdId: "pd-0" });
  const timelineKey = pdDetailQueryKey();

  const seedOnePage = (key: readonly unknown[], pd: Pd) => {
    queryClient.setQueryData<InfiniteData<InfinitePds>>(key, {
      pages: [{ items: [pd], nextCursor: undefined }],
      pageParams: [undefined],
    });
  };

  const pdIn = (key: readonly unknown[]) =>
    queryClient.getQueryData<InfiniteData<InfinitePds>>(key)?.pages[0]
      .items[0] as Pd;

  test("詳細画面の親 PD に自分のいいねが楽観的に反映され件数が増える", async () => {
    seedOnePage(detailKey, aPd("pd-0"));

    await likePd(aPd("pd-0"));

    expect(pdIn(detailKey).likes).toContainEqual({ userId: "me" });
    expect(pdIn(detailKey).likeCount).toBe(1);
  });

  test("同じ PD がタイムラインと詳細の両方にあるとき一度のいいねで両方に反映される", async () => {
    seedOnePage(timelineKey, aPd("pd-0"));
    seedOnePage(detailKey, aPd("pd-0"));

    await likePd(aPd("pd-0"));

    expect(pdIn(timelineKey).likeCount).toBe(1);
    expect(pdIn(detailKey).likeCount).toBe(1);
  });

  test("いいねに失敗すると全画面のいいねが元の状態に巻き戻る", async () => {
    seedOnePage(timelineKey, aPd("pd-0"));
    seedOnePage(detailKey, aPd("pd-0"));
    mutateControl.shouldFail = true;

    await likePd(aPd("pd-0")).catch(() => undefined);

    expect(pdIn(timelineKey).likes).not.toContainEqual({ userId: "me" });
    expect(pdIn(timelineKey).likeCount).toBe(0);
    expect(pdIn(detailKey).likes).not.toContainEqual({ userId: "me" });
    expect(pdIn(detailKey).likeCount).toBe(0);
  });
});
