import { afterEach, describe, expect, it, vi } from "vitest";
import { createStoredValue, type StoredValue } from "@/lib/browser-storage";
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

const openTab = (unfinished: StoredValue, expected = createStorage()) =>
  createForcedSignOut({ unfinished, expected });

const succeed = async () => undefined;
const fail = () => Promise.reject(new Error("offline"));

const createUnfinished = async (userId: string | null) => {
  const storage = createStorage();
  await openTab(storage).start({ userId, signOut: fail });
  return storage;
};

describe("本人と確認できない人のログアウト", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("ログアウトの間は操作を止め、終わったら解除する", async () => {
    const forced = openTab(createStorage());
    const { promise, resolve } = Promise.withResolvers<void>();

    const running = forced.start({ userId: "user_b", signOut: () => promise });
    const during = forced.read();
    resolve();
    await running;

    expect(during).toBe("signingOut");
    expect(forced.read()).toBe("none");
  });

  it("失敗したら、操作を止めたままにする", async () => {
    const forced = openTab(createStorage());

    const outcome = await forced.start({ userId: "user_b", signOut: fail });

    expect(outcome).toBe("failed");
    expect(forced.read()).toBe("failed");
  });

  it("失敗した後にやり直して成功すると、解除する", async () => {
    const forced = openTab(createStorage());
    await forced.start({ userId: "user_b", signOut: fail });

    const outcome = await forced.retry(succeed);

    expect(outcome).toBe("signedOut");
    expect(forced.read()).toBe("none");
    expect(forced.needsResume()).toBe(false);
  });

  it("ログアウトの途中で重ねて呼ばれても、1回しか実行しない", async () => {
    const forced = openTab(createStorage());
    const { promise, resolve } = Promise.withResolvers<void>();
    const signOut = vi.fn(() => promise);

    const first = forced.start({ userId: "user_b", signOut });
    await forced.retry(signOut);
    resolve();
    await first;

    expect(signOut).toHaveBeenCalledOnce();
  });

  it("状態が変わるたびに、購読している画面へ知らせる", async () => {
    const forced = openTab(createStorage());
    const listener = vi.fn();
    const unsubscribe = forced.subscribe(listener);

    await forced.start({ userId: "user_b", signOut: succeed });
    unsubscribe();
    await forced.start({ userId: "user_b", signOut: succeed });

    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("新しくログインすると、操作を止めるのをやめ、読み込み直しても再開しない", async () => {
    const storage = createStorage();
    const forced = openTab(storage);
    await forced.start({ userId: "user_b", signOut: fail });

    forced.reset();

    expect(forced.read()).toBe("none");
    expect(openTab(storage).needsResume()).toBe(false);
  });

  it("端末に保存できなくても、ログアウトできるまで操作を止める", async () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    const forced = openTab(
      createStoredValue({ kind: "localStorage", key: "test" }),
    );

    await forced.start({ userId: "user_b", signOut: fail });

    expect(forced.read()).toBe("failed");
  });

  describe("画面を読み込み直したとき", () => {
    it("ログアウトの途中だったなら、再開が要ると分かる", () => {
      const storage = createStorage();
      openTab(storage).start({
        userId: "user_b",
        signOut: () => new Promise(() => undefined),
      });

      expect(openTab(storage).needsResume()).toBe(true);
    });

    it("ログアウトさせる人のままなら、ログアウトする", async () => {
      const storage = await createUnfinished("user_b");
      const forced = openTab(storage);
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
      const forced = openTab(await createUnfinished("user_b"));

      forced.resume({
        signOut: succeed,
        fetchUserId: () => new Promise(() => undefined),
      });

      expect(forced.read()).toBe("checking");
    });

    it("違う人がログインしているなら、ログアウトさせずに解除する", async () => {
      const storage = await createUnfinished("user_b");
      const forced = openTab(storage);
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
      const forced = openTab(await createUnfinished("user_b"));
      const signOut = vi.fn(succeed);

      await forced.resume({ signOut, fetchUserId: async () => null });

      expect(signOut).toHaveBeenCalledOnce();
    });

    it("今の利用者を確かめられないなら、ログアウトさせずに止めたままにする", async () => {
      const storage = await createUnfinished("user_b");
      const forced = openTab(storage);
      const signOut = vi.fn(succeed);

      const outcome = await forced.resume({ signOut, fetchUserId: fail });

      expect(outcome).toBe("stopped");
      expect(signOut).not.toHaveBeenCalled();
      expect(forced.read()).toBe("unconfirmed");
      expect(storage.read()).toBe("user_b");
    });

    it("ログアウトさせる人が分からないなら、誰がログインしていても止めたままにする", async () => {
      const storage = await createUnfinished(null);
      const forced = openTab(storage);
      const signOut = vi.fn(succeed);

      const outcome = await forced.resume({
        signOut,
        fetchUserId: async () => "user_a",
      });

      expect(outcome).toBe("stopped");
      expect(signOut).not.toHaveBeenCalled();
      expect(forced.read()).toBe("needsSignOut");
      expect(openTab(storage).needsResume()).toBe(true);
    });
  });

  describe("本人確認の途中で別の人になった可能性が残っているとき", () => {
    const leaveInMiddle = () => {
      const unfinished = createStorage();
      const expected = createStorage();
      openTab(unfinished, expected).expectUser("user_a");
      return { unfinished, expected };
    };

    it("読み込み直して元の人のままなら、ログアウトさせずに使える", async () => {
      const { unfinished, expected } = leaveInMiddle();
      const forced = openTab(unfinished, expected);
      const signOut = vi.fn(succeed);

      const outcome = await forced.resume({
        signOut,
        fetchUserId: async () => "user_a",
      });

      expect(outcome).toBe("released");
      expect(signOut).not.toHaveBeenCalled();
      expect(openTab(unfinished, expected).needsResume()).toBe(false);
    });

    it("読み込み直して別の人になっていたら、ログアウトする", async () => {
      const { unfinished, expected } = leaveInMiddle();
      const signOut = vi.fn(succeed);

      const outcome = await openTab(unfinished, expected).resume({
        signOut,
        fetchUserId: async () => "user_b",
      });

      expect(outcome).toBe("signedOut");
      expect(signOut).toHaveBeenCalledOnce();
    });

    it("別の人のログアウトに失敗したら、読み込み直しても止めたままにする", async () => {
      const { unfinished, expected } = leaveInMiddle();
      await openTab(unfinished, expected).resume({
        signOut: fail,
        fetchUserId: async () => "user_b",
      });

      const reloaded = openTab(unfinished, expected);
      await reloaded.resume({
        signOut: fail,
        fetchUserId: async () => "user_b",
      });

      expect(reloaded.read()).toBe("failed");
    });

    it("誰なのかを確認できないなら、止めて可能性を残す", async () => {
      const { unfinished, expected } = leaveInMiddle();
      const forced = openTab(unfinished, expected);

      await forced.resume({ signOut: succeed, fetchUserId: fail });

      expect(forced.read()).toBe("unconfirmed");
      expect(openTab(unfinished, expected).needsResume()).toBe(true);
    });

    it("誰か分からないままログアウトに失敗しても、読み込み直して元の人だと分かれば使える", async () => {
      const { unfinished, expected } = leaveInMiddle();
      await openTab(unfinished, expected).start({
        userId: null,
        signOut: fail,
      });
      const reloaded = openTab(unfinished, expected);

      const outcome = await reloaded.resume({
        signOut: succeed,
        fetchUserId: async () => "user_a",
      });

      expect(outcome).toBe("released");
      expect(unfinished.read()).toBeNull();
    });

    it("元の人だと確認できたら、読み込み直しても確認し直さない", () => {
      const { unfinished, expected } = leaveInMiddle();

      openTab(unfinished, expected).confirmExpectedUser();

      expect(openTab(unfinished, expected).needsResume()).toBe(false);
    });

    it("確認の途中で新しい可能性が生まれたら、古い結果で解除せずに確認し直す", async () => {
      const { unfinished, expected } = leaveInMiddle();
      const forced = openTab(unfinished, expected);
      const signOut = vi.fn(succeed);
      const old = Promise.withResolvers<string>();
      const replies = [old.promise, Promise.resolve("user_b")];

      const resuming = forced.resume({
        signOut,
        fetchUserId: () =>
          replies.shift() ?? Promise.reject(new Error("余分な確認")),
      });
      forced.expectUser("user_a");
      old.resolve("user_a");

      expect(await resuming).toBe("signedOut");
      expect(signOut).toHaveBeenCalledOnce();
    });

    it("印とは別の人だと確認されても、可能性を残す", () => {
      const { unfinished, expected } = leaveInMiddle();

      openTab(unfinished, expected).confirmUser("user_b");

      expect(openTab(unfinished, expected).needsResume()).toBe(true);
    });

    it("印と同じ人だと確認されたら、可能性を残さない", () => {
      const { unfinished, expected } = leaveInMiddle();

      openTab(unfinished, expected).confirmUser("user_a");

      expect(openTab(unfinished, expected).needsResume()).toBe(false);
    });

    it("本人確認が進んでいる間、ほかのタブの操作は止めない", () => {
      const { unfinished, expected } = leaveInMiddle();
      const other = openTab(unfinished, expected);

      other.syncWithOtherTabs();

      expect(other.read()).toBe("none");
      expect(other.isExpecting()).toBe(true);
    });

    it("新しくログインすると、可能性を残さない", () => {
      const { unfinished, expected } = leaveInMiddle();

      openTab(unfinished, expected).reset();

      expect(openTab(unfinished, expected).needsResume()).toBe(false);
    });
  });

  describe("ほかのタブで状況が変わったとき", () => {
    it("ほかのタブでログアウトが要ると分かると、このタブの操作も止める", async () => {
      const storage = createStorage();
      const here = openTab(storage);
      await openTab(storage).start({
        userId: "user_b",
        signOut: fail,
      });

      const change = here.syncWithOtherTabs();

      expect(change).toBe("stopped");
      expect(here.read()).toBe("needsSignOut");
    });

    it("ほかのタブでログインし直すと、このタブの操作を止めるのをやめる", async () => {
      const storage = createStorage();
      const here = openTab(storage);
      await here.start({ userId: "user_b", signOut: fail });
      openTab(storage).reset();

      const change = here.syncWithOtherTabs();

      expect(change).toBe("released");
      expect(here.read()).toBe("none");
    });

    it("ログイン画面にいる間にほかのタブでログインし直していたら、アプリに戻ったときに解除する", async () => {
      const storage = createStorage();
      const here = openTab(storage);
      await here.start({ userId: "user_b", signOut: fail });
      openTab(storage).reset();

      const isReleased = here.releaseIfDoneElsewhere();

      expect(isReleased).toBe(true);
      expect(here.read()).toBe("none");
    });

    it("まだ誰もログインし直していなければ、アプリに戻っても止めたままにする", async () => {
      const here = openTab(createStorage());
      await here.start({ userId: "user_b", signOut: fail });

      const isReleased = here.releaseIfDoneElsewhere();

      expect(isReleased).toBe(false);
      expect(here.read()).toBe("failed");
    });

    it("端末に保存できないなら、アプリに戻っても止めたままにする", async () => {
      const here = openTab({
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
      const here = openTab(createStorage());

      const change = here.syncWithOtherTabs();

      expect(change).toBe("unchanged");
    });

    it("誰なのかを確かめている間にほかのタブでログインし直したら、ログアウトさせない", async () => {
      const storage = await createUnfinished("user_b");
      const here = openTab(storage);
      const signOut = vi.fn(succeed);
      const { promise, resolve } = Promise.withResolvers<string>();

      const resuming = here.resume({ signOut, fetchUserId: () => promise });
      openTab(storage).reset();
      here.syncWithOtherTabs();
      resolve("user_b");
      const outcome = await resuming;

      expect(outcome).toBe("released");
      expect(signOut).not.toHaveBeenCalled();
      expect(here.read()).toBe("none");
    });

    it("ログアウトの通信中にほかのタブでログインし直したら、通信に失敗しても止め直さない", async () => {
      const storage = createStorage();
      const here = openTab(storage);
      const { promise, reject } = Promise.withResolvers<void>();

      const running = here.start({ userId: "user_b", signOut: () => promise });
      openTab(storage).reset();
      here.syncWithOtherTabs();
      reject(new Error("offline"));
      const outcome = await running;

      expect(outcome).toBe("released");
      expect(here.read()).toBe("none");
    });
  });
});
