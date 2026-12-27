import { describe, expect, it, vi } from "vitest";
import { createForcedSignOut } from "./forced-sign-out";

describe("本人と確認できない人のログアウト", () => {
  it("ログアウトの間は操作を止め、終わったら解除する", async () => {
    const forced = createForcedSignOut();
    const { promise, resolve } = Promise.withResolvers<void>();

    const running = forced.run(() => promise);
    const during = forced.read();
    resolve();
    await running;

    expect(during).toBe("signingOut");
    expect(forced.read()).toBe("none");
  });

  it("失敗したら、操作を止めたままにする", async () => {
    const forced = createForcedSignOut();

    await forced.run(() => Promise.reject(new Error("offline")));

    expect(forced.read()).toBe("failed");
  });

  it("失敗した後にやり直して成功すると、解除する", async () => {
    const forced = createForcedSignOut();
    await forced.run(() => Promise.reject(new Error("offline")));

    await forced.run(async () => undefined);

    expect(forced.read()).toBe("none");
  });

  it("ログアウトの途中で重ねて呼ばれても、1回しか実行しない", async () => {
    const forced = createForcedSignOut();
    const { promise, resolve } = Promise.withResolvers<void>();
    const signOut = vi.fn(() => promise);

    const first = forced.run(signOut);
    await forced.run(signOut);
    resolve();
    await first;

    expect(signOut).toHaveBeenCalledOnce();
  });

  it("状態が変わるたびに、購読している画面へ知らせる", async () => {
    const forced = createForcedSignOut();
    const listener = vi.fn();
    const unsubscribe = forced.subscribe(listener);

    await forced.run(async () => undefined);
    unsubscribe();
    await forced.run(async () => undefined);

    expect(listener).toHaveBeenCalledTimes(2);
  });
});
