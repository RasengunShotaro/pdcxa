import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSignedInUserWatch,
  type SignedInUserWatch,
} from "./signed-in-user-watch";

const INTERVAL_MS = 1_000;

const openTab = (reply: () => Promise<string>) => {
  const shown: string[] = [];
  const reloadPage = vi.fn();
  const fetchUser = vi.fn(async () => {
    const id = await reply();
    return { id, show: () => shown.push(id) };
  });
  const watch = createSignedInUserWatch({
    fetchUser,
    reloadPage,
    intervalMs: INTERVAL_MS,
  });
  return { watch, shown, reloadPage, fetchUser };
};

const comeBack = (watch: SignedInUserWatch) => {
  watch.leave();
  return watch.check();
};

const passInterval = () => vi.advanceTimersByTimeAsync(INTERVAL_MS);

describe("タブに戻ったときの利用者の確認", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("同じ人のままなら、読み込み直さずに最新の情報を表示する", async () => {
    const { watch, shown, reloadPage } = openTab(async () => "user_a");
    watch.see("user_a");
    await passInterval();

    await watch.check();

    expect(shown).toEqual(["user_a"]);
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it("別の人に替わっていたら、その人の情報を混ぜずに読み込み直す", async () => {
    const { watch, shown, reloadPage } = openTab(async () => "user_b");
    watch.see("user_a");
    await passInterval();

    await watch.check();

    expect(shown).toEqual([]);
    expect(reloadPage).toHaveBeenCalledOnce();
  });

  it("操作の後の取り直しで別の人だと分かったときも、読み込み直す", () => {
    const { watch, reloadPage } = openTab(async () => "user_b");
    watch.see("user_a");

    watch.see("user_b");

    expect(reloadPage).toHaveBeenCalledOnce();
  });

  it("確認に失敗しただけなら、表示も画面も変えない", async () => {
    const { watch, shown, reloadPage } = openTab(() =>
      Promise.reject(new Error("offline")),
    );
    watch.see("user_a");
    await passInterval();

    await watch.check();

    expect(shown).toEqual([]);
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it("最初の取得に失敗していたら、戻ったときに取得した人を表示する", async () => {
    const { watch, shown, reloadPage } = openTab(async () => "user_a");
    watch.see(null);
    await passInterval();

    await watch.check();

    expect(shown).toEqual(["user_a"]);
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it("戻ったことが重ねて伝わっても、1 回しか通信しない", async () => {
    const { watch, fetchUser } = openTab(async () => "user_a");
    watch.see("user_a");
    await passInterval();

    await Promise.all([watch.check(), watch.check()]);
    await passInterval();

    expect(fetchUser).toHaveBeenCalledOnce();
  });

  it("間隔をあけずに戻ったときは、間隔が過ぎてから 1 回だけ確認する", async () => {
    const { watch, fetchUser } = openTab(async () => "user_a");
    watch.see("user_a");
    await passInterval();
    await comeBack(watch);
    await comeBack(watch);
    await comeBack(watch);

    await passInterval();
    await passInterval();

    expect(fetchUser).toHaveBeenCalledTimes(2);
  });

  it("画面を離れた後は、待っていた確認をしない", async () => {
    const { watch, fetchUser } = openTab(async () => "user_a");
    watch.see("user_a");
    await watch.check();

    watch.stop();
    await passInterval();

    expect(fetchUser).not.toHaveBeenCalled();
  });

  it("確認の途中で画面を離れたら、結果を使わない", async () => {
    const { promise, resolve } = Promise.withResolvers<string>();
    const { watch, reloadPage } = openTab(() => promise);
    watch.see("user_a");
    await passInterval();

    const checking = watch.check();
    watch.stop();
    resolve("user_b");
    await checking;

    expect(reloadPage).not.toHaveBeenCalled();
  });
});
