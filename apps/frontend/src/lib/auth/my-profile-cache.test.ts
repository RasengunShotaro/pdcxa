import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { getFetchMeQueryKey } from "@/schema/api";
import {
  変更後の自分の情報を表示する,
  自分の情報のほかを取り直す,
} from "./my-profile-cache";

const aResponse = () => ({
  status: 200 as const,
  headers: new Headers(),
  data: {
    id: "user_a",
    displayName: "前の名前",
    imageUrl: null,
    userName: "taro",
    email: "taro@example.com",
  },
});

const createShown = () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(getFetchMeQueryKey(), aResponse());
  const shown = () =>
    queryClient.getQueryData<ReturnType<typeof aResponse>>(getFetchMeQueryKey())
      ?.data;
  return { queryClient, shown };
};

describe("変更後の自分の情報の表示", () => {
  it("変更の応答で届いた表示名を、取り直さなくても表示する", () => {
    const { queryClient, shown } = createShown();

    変更後の自分の情報を表示する({
      queryClient,
      changes: { ...aResponse().data, displayName: "新しい名前" },
    });

    expect(shown()?.displayName).toBe("新しい名前");
  });

  it("画像だけが届いたときは、ほかの情報を残す", () => {
    const { queryClient, shown } = createShown();

    変更後の自分の情報を表示する({
      queryClient,
      changes: { imageUrl: "/api/avatar/new.jpg" },
    });

    expect(shown()).toMatchObject({
      displayName: "前の名前",
      imageUrl: "/api/avatar/new.jpg",
    });
  });

  it("別の人の情報が届いたら、表示中の人の情報に混ぜない", () => {
    const { queryClient, shown } = createShown();

    変更後の自分の情報を表示する({
      queryClient,
      changes: { ...aResponse().data, id: "user_b", displayName: "花子" },
    });

    expect(shown()).toMatchObject({ id: "user_a", displayName: "前の名前" });
  });
});

describe("誰か分かる前に読んだ内容の取り直し", () => {
  it("表示していない内容は捨て、自分の情報は残す", async () => {
    const { queryClient, shown } = createShown();
    queryClient.setQueryData(["投稿"], "前の人の投稿");

    await 自分の情報のほかを取り直す(queryClient);

    expect(queryClient.getQueryData(["投稿"])).toBeUndefined();
    expect(shown()?.id).toBe("user_a");
  });

  it("自分の情報は、重ねて取り直さない", async () => {
    const { queryClient } = createShown();
    const invalidated = vi.fn();
    queryClient.getQueryCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "invalidate") {
        invalidated(event.query.queryKey);
      }
    });

    await 自分の情報のほかを取り直す(queryClient);

    expect(invalidated).not.toHaveBeenCalled();
  });
});
