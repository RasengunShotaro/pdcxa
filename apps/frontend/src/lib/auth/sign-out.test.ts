import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAuthApi } from "./auth-client";
import { createAuthTestServer } from "./auth-test-server";
import { createEndSession, signOutAndLeave } from "./sign-out";

const createSilentServer = () =>
  createAuthApi({
    send: (_, init) =>
      new Promise((_resolve, reject) => {
        const signal = init?.signal;
        signal?.addEventListener("abort", () => reject(signal.reason));
      }),
    onSessionExpired: () => undefined,
  });

describe("createEndSession", () => {
  it("サーバーにログアウトを伝える", async () => {
    const { client, requests } = createAuthTestServer({
      status: 200,
      body: { success: true },
    });

    await createEndSession({ client, timeoutMs: 1000 })();

    expect(requests).toMatchObject([
      { method: "POST", path: "/api/auth/sign-out" },
    ]);
  });

  it.each([
    ["サーバーが断った", { status: 500 }],
    ["通信できない", "offline"],
  ] as const)("%sときは、ログアウトできたことにしない", async (_, reply) => {
    const { client } = createAuthTestServer(reply);

    await expect(
      createEndSession({ client, timeoutMs: 1000 })(),
    ).rejects.toThrow();
  });

  it("サーバーが応答しないときは、時間切れで失敗にする", async () => {
    await expect(
      createEndSession({ client: createSilentServer(), timeoutMs: 1 })(),
    ).rejects.toThrow();
  });
});

describe("signOutAndLeave", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const createScreen = () => {
    const events: string[] = [];
    let pathname = "/profile";
    return {
      events,
      arrive: () => {
        pathname = "/signin";
      },
      ports: {
        endSession: async () => {
          events.push("ログアウトした");
        },
        clearCache: () => {
          events.push("前の人のデータを消した");
        },
        goToSignIn: () => {
          events.push("移動を始めた");
        },
        hasArrived: () => pathname === "/signin",
        loadSignIn: () => {
          events.push("全体を読み込んだ");
        },
      },
    };
  };

  it("ログイン画面へ移り終えるまで、完了にしない", async () => {
    const { events, ports } = createScreen();

    signOutAndLeave(ports).then(() => events.push("完了した"));
    await vi.advanceTimersByTimeAsync(1000);

    expect(events).toEqual([
      "ログアウトした",
      "前の人のデータを消した",
      "移動を始めた",
    ]);
  });

  it("サーバーでログアウトできたら、画面を移る前に前の人のデータを消す", async () => {
    const { ports } = createScreen();
    const queryClient = new QueryClient();
    queryClient.setQueryData(["user"], "前の人");
    const seenOnLeaving: unknown[] = [];

    signOutAndLeave({
      ...ports,
      clearCache: () => queryClient.clear(),
      goToSignIn: () => {
        seenOnLeaving.push(queryClient.getQueryData(["user"]));
      },
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(seenOnLeaving).toEqual([undefined]);
  });

  it("ログイン画面へ移り終えたら、完了にする", async () => {
    const { events, arrive, ports } = createScreen();

    signOutAndLeave(ports).then(() => events.push("完了した"));
    await vi.advanceTimersByTimeAsync(1000);
    arrive();
    await vi.advanceTimersByTimeAsync(1000);

    expect(events).toEqual([
      "ログアウトした",
      "前の人のデータを消した",
      "移動を始めた",
      "完了した",
    ]);
  });

  it("ログアウトに失敗したら、画面を移らず失敗を返す", async () => {
    const { events, ports } = createScreen();

    await expect(
      signOutAndLeave({
        ...ports,
        endSession: () => Promise.reject(new Error("offline")),
      }),
    ).rejects.toThrow("offline");
    expect(events).toEqual([]);
  });

  it("ログアウトできたのに移れないときは、失敗にせず全体を読み込んで移る", async () => {
    const { events, ports } = createScreen();

    signOutAndLeave(ports).then(() => events.push("完了した"));
    await vi.advanceTimersByTimeAsync(60_000);

    expect(events).toEqual([
      "ログアウトした",
      "前の人のデータを消した",
      "移動を始めた",
      "全体を読み込んだ",
      "完了した",
    ]);
  });
});
