import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { getFetchMeQueryKey } from "@/schema/api";
import type { FetchMe200 } from "@/schema/models";
import { createFetchLatestUser } from "./use-fetch-latest-user";

const aResponse = (overrides: Partial<FetchMe200> = {}) => ({
  status: 200 as const,
  headers: new Headers(),
  data: {
    id: "user_a",
    displayName: "太郎",
    imageUrl: null,
    userName: "taro",
    email: "taro@example.com",
    ...overrides,
  },
});

const shownName = (queryClient: QueryClient) =>
  queryClient.getQueryData<ReturnType<typeof aResponse>>(getFetchMeQueryKey())
    ?.data.displayName;

describe("最新の自分の情報の取得", () => {
  it("表示すると決めるまで、画面の表示は変えない", async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(getFetchMeQueryKey(), aResponse());

    const user = await createFetchLatestUser({
      queryClient,
      fetchMe: async () => aResponse({ id: "user_b", displayName: "花子" }),
    })();

    expect(user?.id).toBe("user_b");
    expect(shownName(queryClient)).toBe("太郎");
  });

  it("表示すると、最新の情報に替わる", async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(getFetchMeQueryKey(), aResponse());

    const user = await createFetchLatestUser({
      queryClient,
      fetchMe: async () => aResponse({ displayName: "新しい名前" }),
    })();
    user?.show();

    expect(shownName(queryClient)).toBe("新しい名前");
  });

  it("取得している間に表示名を変更していたら、古い情報で上書きしない", async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(getFetchMeQueryKey(), aResponse());

    const user = await createFetchLatestUser({
      queryClient,
      fetchMe: async () => {
        queryClient.setQueryData(
          getFetchMeQueryKey(),
          aResponse({ displayName: "変更した名前" }),
        );
        return aResponse({ displayName: "変更する前の名前" });
      },
    })();
    user?.show();

    expect(shownName(queryClient)).toBe("変更した名前");
  });
});
