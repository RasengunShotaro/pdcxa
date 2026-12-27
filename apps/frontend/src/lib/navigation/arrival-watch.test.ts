import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createArrivalWatch } from "./arrival-watch";

const createScreen = () => {
  const loaded: string[] = [];
  let hasArrived = false;
  return {
    loaded,
    arrive: () => {
      hasArrived = true;
    },
    watch: createArrivalWatch({
      hasArrived: () => hasArrived,
      loadPage: () => {
        loaded.push("全体を読み込んだ");
      },
      limitMs: 1000,
    }),
  };
};

describe("createArrivalWatch", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("移動が終わって目的の画面にいれば、読み込み直さない", () => {
    const { loaded, arrive, watch } = createScreen();
    watch.start();

    arrive();
    watch.settle();
    vi.advanceTimersByTime(60_000);

    expect(loaded).toEqual([]);
  });

  it("移動が終わったのに目的の画面にいなければ、待たずに全体を読み込む", () => {
    const { loaded, watch } = createScreen();
    watch.start();

    watch.settle();

    expect(loaded).toEqual(["全体を読み込んだ"]);
  });

  it("移動がいつまでも終わらなければ、全体を読み込む", () => {
    const { loaded, watch } = createScreen();
    watch.start();

    vi.advanceTimersByTime(60_000);

    expect(loaded).toEqual(["全体を読み込んだ"]);
  });

  it("読み込み直した後に移動の終わりが届いても、もう一度は読み込まない", () => {
    const { loaded, watch } = createScreen();
    watch.start();
    vi.advanceTimersByTime(60_000);

    watch.settle();

    expect(loaded).toEqual(["全体を読み込んだ"]);
  });

  it("移動を始めていなければ、何もしない", () => {
    const { loaded, watch } = createScreen();

    watch.settle();

    expect(loaded).toEqual([]);
  });
});
