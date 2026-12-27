import { describe, expect, it, vi } from "vitest";
import { createShownLoadFailure } from "./shown-load-failure";

describe("自分の情報の失敗を画面の中で伝えているかの共有", () => {
  it("伝え始めてから終わるまでの間だけ、伝えていると答える", () => {
    const failure = createShownLoadFailure();

    const before = failure.isShown();
    const hide = failure.show();
    const during = failure.isShown();
    hide();

    expect([before, during, failure.isShown()]).toEqual([false, true, false]);
  });

  it("2 か所で伝えていて片方が終わっても、伝えていると答える", () => {
    const failure = createShownLoadFailure();
    const hideFirst = failure.show();
    failure.show();

    hideFirst();

    expect(failure.isShown()).toBe(true);
  });

  it("伝え始めと終わりを、購読をやめるまで知らせる", () => {
    const failure = createShownLoadFailure();
    const listener = vi.fn();
    const unsubscribe = failure.subscribe(listener);

    failure.show()();
    unsubscribe();
    failure.show();

    expect(listener).toHaveBeenCalledTimes(2);
  });
});
