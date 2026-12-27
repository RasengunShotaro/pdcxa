import { QueryObserver } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { makeQueryClient } from "./query-client";

const createScreen = () => {
  const queryClient = makeQueryClient();
  const names = ["前の名前", "新しい名前"];
  const queryFn = vi.fn(async () => names.shift() ?? "余分な取得");
  const open = () => {
    const observer = new QueryObserver(queryClient, {
      queryKey: ["投稿の詳細"],
      queryFn,
    });
    return { observer, close: observer.subscribe(() => undefined) };
  };
  return { queryClient, queryFn, open };
};

describe("画面を開き直したときの内容", () => {
  it("閉じている間に古くなった内容は、次に開いたときに取り直す", async () => {
    const { queryClient, open } = createScreen();
    const first = open();
    await vi.waitFor(() =>
      expect(first.observer.getCurrentResult().data).toBe("前の名前"),
    );
    first.close();
    await queryClient.invalidateQueries({ queryKey: ["投稿の詳細"] });

    const second = open();

    await vi.waitFor(() =>
      expect(second.observer.getCurrentResult().data).toBe("新しい名前"),
    );
    second.close();
  });

  it("取り直している間も、前の内容を表示し続ける", async () => {
    const { queryClient, open } = createScreen();
    const first = open();
    await vi.waitFor(() =>
      expect(first.observer.getCurrentResult().data).toBe("前の名前"),
    );
    first.close();
    await queryClient.invalidateQueries({ queryKey: ["投稿の詳細"] });

    const second = open();

    expect(second.observer.getCurrentResult()).toMatchObject({
      data: "前の名前",
      isPending: false,
    });
    second.close();
  });

  it("古くなっていない内容は、開き直しても取り直さない", async () => {
    const { queryFn, open } = createScreen();
    const first = open();
    await vi.waitFor(() =>
      expect(first.observer.getCurrentResult().data).toBe("前の名前"),
    );
    first.close();

    open().close();

    expect(queryFn).toHaveBeenCalledOnce();
  });
});
