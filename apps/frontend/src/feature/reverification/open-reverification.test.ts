import { describe, expect, it, vi } from "vitest";
import { createOpenReverification } from "./open-reverification";

describe("本人確認の画面が開いているかの共有", () => {
  it("開いてから閉じるまでの間だけ、開いていると伝える", () => {
    const reverification = createOpenReverification();

    const before = reverification.isOpen();
    reverification.open();
    const during = reverification.isOpen();
    reverification.close();

    expect([before, during, reverification.isOpen()]).toEqual([
      false,
      true,
      false,
    ]);
  });

  it("閉じたことを 1 回だけ知らせる", () => {
    const reverification = createOpenReverification();
    const listener = vi.fn();
    reverification.subscribeClosed(listener);

    reverification.open();
    reverification.close();
    reverification.close();

    expect(listener).toHaveBeenCalledOnce();
  });

  it("閉じた後に確認を頼むと、知らせる", () => {
    const reverification = createOpenReverification();
    const listener = vi.fn();
    reverification.subscribeClosed(listener);

    reverification.confirmIfClosed();

    expect(listener).toHaveBeenCalledOnce();
  });

  it("開いている間に確認を頼んでも、閉じるまで知らせない", () => {
    const reverification = createOpenReverification();
    const listener = vi.fn();
    reverification.subscribeClosed(listener);
    reverification.open();

    reverification.confirmIfClosed();

    expect(listener).not.toHaveBeenCalled();
  });
});
