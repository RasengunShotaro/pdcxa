import { afterEach, describe, expect, it, vi } from "vitest";
import { createStoredValue } from "@/lib/browser-storage";
import { createForcedSignOut } from "./forced-sign-out";

const createStorage = () => {
  let value: string | null = null;
  return {
    read: () => value,
    write: (next: string) => {
      value = next;
    },
    remove: () => {
      value = null;
    },
  };
};

const failToSignOut = () => Promise.reject(new Error("offline"));

describe("本人と確認できない人のログアウト", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("ログアウトの間は操作を止め、終わったら解除する", async () => {
    const forced = createForcedSignOut(createStorage());
    const { promise, resolve } = Promise.withResolvers<void>();

    const running = forced.run(() => promise);
    const during = forced.read();
    resolve();
    await running;

    expect(during).toBe("signingOut");
    expect(forced.read()).toBe("none");
  });

  it("失敗したら、操作を止めたままにする", async () => {
    const forced = createForcedSignOut(createStorage());

    await forced.run(failToSignOut);

    expect(forced.read()).toBe("failed");
  });

  it("失敗した後にやり直して成功すると、解除する", async () => {
    const forced = createForcedSignOut(createStorage());
    await forced.run(failToSignOut);

    await forced.run(async () => undefined);

    expect(forced.read()).toBe("none");
  });

  it("ログアウトの途中で重ねて呼ばれても、1回しか実行しない", async () => {
    const forced = createForcedSignOut(createStorage());
    const { promise, resolve } = Promise.withResolvers<void>();
    const signOut = vi.fn(() => promise);

    const first = forced.run(signOut);
    await forced.run(signOut);
    resolve();
    await first;

    expect(signOut).toHaveBeenCalledOnce();
  });

  it("状態が変わるたびに、購読している画面へ知らせる", async () => {
    const forced = createForcedSignOut(createStorage());
    const listener = vi.fn();
    const unsubscribe = forced.subscribe(listener);

    await forced.run(async () => undefined);
    unsubscribe();
    await forced.run(async () => undefined);

    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("ログアウトに失敗したまま画面を読み込み直すと、再開が要ると分かる", async () => {
    const storage = createStorage();
    await createForcedSignOut(storage).run(failToSignOut);

    const reloaded = createForcedSignOut(storage);

    expect(reloaded.needsResume()).toBe(true);
  });

  it("ログアウトの途中で画面を読み込み直しても、再開が要ると分かる", () => {
    const storage = createStorage();
    createForcedSignOut(storage).run(() => new Promise(() => undefined));

    const reloaded = createForcedSignOut(storage);

    expect(reloaded.needsResume()).toBe(true);
  });

  it("ログアウトに成功した後は、画面を読み込み直しても再開しない", async () => {
    const storage = createStorage();
    await createForcedSignOut(storage).run(async () => undefined);

    const reloaded = createForcedSignOut(storage);

    expect(reloaded.needsResume()).toBe(false);
  });

  it("新しくログインすると、操作を止めるのをやめ、読み込み直しても再開しない", async () => {
    const storage = createStorage();
    const forced = createForcedSignOut(storage);
    await forced.run(failToSignOut);

    forced.reset();

    expect(forced.read()).toBe("none");
    expect(createForcedSignOut(storage).needsResume()).toBe(false);
  });

  it("端末に保存できなくても、ログアウトできるまで操作を止める", async () => {
    vi.spyOn(window, "sessionStorage", "get").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    const forced = createForcedSignOut(
      createStoredValue({ kind: "sessionStorage", key: "test" }),
    );

    await forced.run(failToSignOut);

    expect(forced.read()).toBe("failed");
    expect(forced.needsResume()).toBe(false);
  });
});
