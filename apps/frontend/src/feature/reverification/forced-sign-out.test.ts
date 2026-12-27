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

const succeed = async () => undefined;
const fail = () => Promise.reject(new Error("offline"));

const createUnfinished = async (userId: string | null) => {
  const storage = createStorage();
  await createForcedSignOut(storage).start({ userId, signOut: fail });
  return storage;
};

describe("本人と確認できない人のログアウト", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("ログアウトの間は操作を止め、終わったら解除する", async () => {
    const forced = createForcedSignOut(createStorage());
    const { promise, resolve } = Promise.withResolvers<void>();

    const running = forced.start({ userId: "user_b", signOut: () => promise });
    const during = forced.read();
    resolve();
    await running;

    expect(during).toBe("signingOut");
    expect(forced.read()).toBe("none");
  });

  it("失敗したら、操作を止めたままにする", async () => {
    const forced = createForcedSignOut(createStorage());

    const outcome = await forced.start({ userId: "user_b", signOut: fail });

    expect(outcome).toBe("failed");
    expect(forced.read()).toBe("failed");
  });

  it("失敗した後にやり直して成功すると、解除する", async () => {
    const forced = createForcedSignOut(createStorage());
    await forced.start({ userId: "user_b", signOut: fail });

    const outcome = await forced.retry(succeed);

    expect(outcome).toBe("signedOut");
    expect(forced.read()).toBe("none");
    expect(forced.needsResume()).toBe(false);
  });

  it("ログアウトの途中で重ねて呼ばれても、1回しか実行しない", async () => {
    const forced = createForcedSignOut(createStorage());
    const { promise, resolve } = Promise.withResolvers<void>();
    const signOut = vi.fn(() => promise);

    const first = forced.start({ userId: "user_b", signOut });
    await forced.retry(signOut);
    resolve();
    await first;

    expect(signOut).toHaveBeenCalledOnce();
  });

  it("状態が変わるたびに、購読している画面へ知らせる", async () => {
    const forced = createForcedSignOut(createStorage());
    const listener = vi.fn();
    const unsubscribe = forced.subscribe(listener);

    await forced.start({ userId: "user_b", signOut: succeed });
    unsubscribe();
    await forced.start({ userId: "user_b", signOut: succeed });

    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("新しくログインすると、操作を止めるのをやめ、読み込み直しても再開しない", async () => {
    const storage = createStorage();
    const forced = createForcedSignOut(storage);
    await forced.start({ userId: "user_b", signOut: fail });

    forced.reset();

    expect(forced.read()).toBe("none");
    expect(createForcedSignOut(storage).needsResume()).toBe(false);
  });

  it("端末に保存できなくても、ログアウトできるまで操作を止める", async () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    const forced = createForcedSignOut(
      createStoredValue({ kind: "localStorage", key: "test" }),
    );

    await forced.start({ userId: "user_b", signOut: fail });

    expect(forced.read()).toBe("failed");
  });

  describe("画面を読み込み直したとき", () => {
    it("ログアウトの途中だったなら、再開が要ると分かる", () => {
      const storage = createStorage();
      createForcedSignOut(storage).start({
        userId: "user_b",
        signOut: () => new Promise(() => undefined),
      });

      expect(createForcedSignOut(storage).needsResume()).toBe(true);
    });

    it("ログアウトさせる人のままなら、ログアウトする", async () => {
      const storage = await createUnfinished("user_b");
      const forced = createForcedSignOut(storage);
      const signOut = vi.fn(succeed);

      const outcome = await forced.resume({
        signOut,
        fetchUserId: async () => "user_b",
      });

      expect(outcome).toBe("signedOut");
      expect(signOut).toHaveBeenCalledOnce();
      expect(forced.needsResume()).toBe(false);
    });

    it("誰なのかを確かめている間も、操作を止める", async () => {
      const forced = createForcedSignOut(await createUnfinished("user_b"));

      forced.resume({
        signOut: succeed,
        fetchUserId: () => new Promise(() => undefined),
      });

      expect(forced.read()).toBe("signingOut");
    });

    it("違う人がログインしているなら、ログアウトさせずに解除する", async () => {
      const storage = await createUnfinished("user_b");
      const forced = createForcedSignOut(storage);
      const signOut = vi.fn(succeed);

      const outcome = await forced.resume({
        signOut,
        fetchUserId: async () => "user_a",
      });

      expect(outcome).toBe("released");
      expect(signOut).not.toHaveBeenCalled();
      expect(forced.read()).toBe("none");
      expect(storage.read()).toBeNull();
    });

    it("誰もログインしていないなら、ログアウトを終わらせてログイン画面へ移す", async () => {
      const forced = createForcedSignOut(await createUnfinished("user_b"));
      const signOut = vi.fn(succeed);

      await forced.resume({ signOut, fetchUserId: async () => null });

      expect(signOut).toHaveBeenCalledOnce();
    });

    it("今の利用者を確かめられないなら、ログアウトさせずに止めたままにする", async () => {
      const storage = await createUnfinished("user_b");
      const forced = createForcedSignOut(storage);
      const signOut = vi.fn(succeed);

      const outcome = await forced.resume({ signOut, fetchUserId: fail });

      expect(outcome).toBe("stopped");
      expect(signOut).not.toHaveBeenCalled();
      expect(forced.read()).toBe("unconfirmed");
      expect(storage.read()).toBe("user_b");
    });

    it("ログアウトさせる人が分からないなら、誰がログインしていても止めたままにする", async () => {
      const storage = await createUnfinished(null);
      const forced = createForcedSignOut(storage);
      const signOut = vi.fn(succeed);

      const outcome = await forced.resume({
        signOut,
        fetchUserId: async () => "user_a",
      });

      expect(outcome).toBe("stopped");
      expect(signOut).not.toHaveBeenCalled();
      expect(forced.read()).toBe("needsSignOut");
      expect(createForcedSignOut(storage).needsResume()).toBe(true);
    });
  });

  describe("ほかのタブで状況が変わったとき", () => {
    it("ほかのタブでログアウトが要ると分かると、このタブの操作も止める", async () => {
      const storage = createStorage();
      const here = createForcedSignOut(storage);
      await createForcedSignOut(storage).start({
        userId: "user_b",
        signOut: fail,
      });

      const change = here.syncWithOtherTabs();

      expect(change).toBe("stopped");
      expect(here.read()).toBe("needsSignOut");
    });

    it("ほかのタブでログインし直すと、このタブの操作を止めるのをやめる", async () => {
      const storage = createStorage();
      const here = createForcedSignOut(storage);
      await here.start({ userId: "user_b", signOut: fail });
      createForcedSignOut(storage).reset();

      const change = here.syncWithOtherTabs();

      expect(change).toBe("released");
      expect(here.read()).toBe("none");
    });

    it("ログイン画面にいる間にほかのタブでログインし直していたら、アプリに戻ったときに解除する", async () => {
      const storage = createStorage();
      const here = createForcedSignOut(storage);
      await here.start({ userId: "user_b", signOut: fail });
      createForcedSignOut(storage).reset();

      const isReleased = here.releaseIfDoneElsewhere();

      expect(isReleased).toBe(true);
      expect(here.read()).toBe("none");
    });

    it("まだ誰もログインし直していなければ、アプリに戻っても止めたままにする", async () => {
      const here = createForcedSignOut(createStorage());
      await here.start({ userId: "user_b", signOut: fail });

      const isReleased = here.releaseIfDoneElsewhere();

      expect(isReleased).toBe(false);
      expect(here.read()).toBe("failed");
    });

    it("端末に保存できないなら、アプリに戻っても止めたままにする", async () => {
      const here = createForcedSignOut({
        read: () => null,
        write: () => undefined,
        remove: () => undefined,
      });
      await here.start({ userId: "user_b", signOut: fail });

      const isReleased = here.releaseIfDoneElsewhere();

      expect(isReleased).toBe(false);
      expect(here.read()).toBe("failed");
    });

    it("このタブの状況と食い違わなければ、何も変えない", () => {
      const here = createForcedSignOut(createStorage());

      const change = here.syncWithOtherTabs();

      expect(change).toBe("unchanged");
    });

    it("誰なのかを確かめている間にほかのタブでログインし直したら、ログアウトさせない", async () => {
      const storage = await createUnfinished("user_b");
      const here = createForcedSignOut(storage);
      const signOut = vi.fn(succeed);
      const { promise, resolve } = Promise.withResolvers<string>();

      const resuming = here.resume({ signOut, fetchUserId: () => promise });
      createForcedSignOut(storage).reset();
      here.syncWithOtherTabs();
      resolve("user_b");
      const outcome = await resuming;

      expect(outcome).toBe("released");
      expect(signOut).not.toHaveBeenCalled();
      expect(here.read()).toBe("none");
    });

    it("ログアウトの通信中にほかのタブでログインし直したら、通信に失敗しても止め直さない", async () => {
      const storage = createStorage();
      const here = createForcedSignOut(storage);
      const { promise, reject } = Promise.withResolvers<void>();

      const running = here.start({ userId: "user_b", signOut: () => promise });
      createForcedSignOut(storage).reset();
      here.syncWithOtherTabs();
      reject(new Error("offline"));
      const outcome = await running;

      expect(outcome).toBe("released");
      expect(here.read()).toBe("none");
    });
  });
});
