import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSignedInUserWatch,
  type SignedInUserWatch,
} from "./signed-in-user-watch";

const INTERVAL_MS = 1_000;

const openTab = (
  reply: () => Promise<string>,
  isPaused: () => boolean = () => false,
) => {
  const shown: string[] = [];
  const onDifferentPerson = vi.fn();
  const onIdentifiedLate = vi.fn();
  const onSamePerson = vi.fn();
  const fetchUser = vi.fn(async () => {
    const id = await reply();
    return { id, show: () => shown.push(id) };
  });
  const watch = createSignedInUserWatch({
    fetchUser,
    isPaused,
    onDifferentPerson,
    onIdentifiedLate,
    onSamePerson,
    intervalMs: INTERVAL_MS,
  });
  return {
    watch,
    shown,
    onDifferentPerson,
    onIdentifiedLate,
    onSamePerson,
    fetchUser,
  };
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

  it("同じ人のままなら、知らせずに最新の情報を表示する", async () => {
    const { watch, shown, onDifferentPerson } = openTab(async () => "user_a");
    watch.see("user_a");
    await passInterval();

    await watch.check();

    expect(shown).toEqual(["user_a"]);
    expect(onDifferentPerson).not.toHaveBeenCalled();
  });

  it("別の人に替わっていたら、その人の情報を混ぜずに知らせる", async () => {
    const { watch, shown, onDifferentPerson } = openTab(async () => "user_b");
    watch.see("user_a");
    await passInterval();

    await watch.check();

    expect(shown).toEqual([]);
    expect(onDifferentPerson).toHaveBeenCalledOnce();
  });

  it("操作の後の取り直しで別の人だと分かったときも、知らせる", () => {
    const { watch, onDifferentPerson } = openTab(async () => "user_b");
    watch.see("user_a");

    watch.see("user_b");

    expect(onDifferentPerson).toHaveBeenCalledOnce();
  });

  it("確認に失敗しただけなら、表示も画面も変えない", async () => {
    const { watch, shown, onDifferentPerson } = openTab(() =>
      Promise.reject(new Error("offline")),
    );
    watch.see("user_a");
    await passInterval();

    await watch.check();

    expect(shown).toEqual([]);
    expect(onDifferentPerson).not.toHaveBeenCalled();
  });

  it("最初の取得に失敗していたら、戻ったときに取得した人を表示する", async () => {
    const { watch, shown, onDifferentPerson } = openTab(async () => "user_a");
    watch.miss();
    await passInterval();

    await watch.check();

    expect(shown).toEqual(["user_a"]);
    expect(onDifferentPerson).not.toHaveBeenCalled();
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
    const { watch, onDifferentPerson } = openTab(() => promise);
    watch.see("user_a");
    await passInterval();

    const checking = watch.check();
    watch.stop();
    resolve("user_b");
    await checking;

    expect(onDifferentPerson).not.toHaveBeenCalled();
  });

  it("別の人に替わったことを、誰に替わったかと一緒に伝える", async () => {
    const { watch, onDifferentPerson } = openTab(async () => "user_b");
    watch.see("user_a");
    await passInterval();

    await watch.check();

    expect(onDifferentPerson).toHaveBeenCalledWith("user_b");
  });

  it("画面が隠れてから戻ったときは、間隔をあけずに確認する", async () => {
    const { watch, fetchUser } = openTab(async () => "user_a");
    watch.see("user_a");
    await passInterval();
    await watch.check();

    watch.hide();
    await watch.check();

    expect(fetchUser).toHaveBeenCalledTimes(2);
  });

  it("確認の途中で隠れて戻ったら、終わってからもう一度だけ確認する", async () => {
    const replies = [
      Promise.withResolvers<string>(),
      Promise.withResolvers<string>(),
    ];
    const waiting = [...replies];
    const { watch, fetchUser, onDifferentPerson } = openTab(
      () => waiting.shift()?.promise ?? Promise.reject(new Error("余分")),
    );
    watch.see("user_a");
    watch.hide();
    const first = watch.check();

    watch.hide();
    watch.check();
    watch.check();
    const requestsWhileRunning = fetchUser.mock.calls.length;
    replies[0].resolve("user_a");
    replies[1].resolve("user_b");
    await first;
    await vi.advanceTimersByTimeAsync(0);

    expect(requestsWhileRunning).toBe(1);
    expect(fetchUser).toHaveBeenCalledTimes(2);
    expect(onDifferentPerson).toHaveBeenCalledOnce();
  });

  it("本人確認の間は確認せず、終わった後に確認する", async () => {
    const pause = { isOn: true };
    const { watch, fetchUser } = openTab(
      async () => "user_a",
      () => pause.isOn,
    );
    watch.see("user_a");
    watch.hide();
    await watch.check();
    const requestsWhilePaused = fetchUser.mock.calls.length;

    pause.isOn = false;
    await watch.check();

    expect(requestsWhilePaused).toBe(0);
    expect(fetchUser).toHaveBeenCalledOnce();
  });

  it("確認の途中で本人確認が始まったら、結果を使わず、終わった後に確認し直す", async () => {
    const pause = { isOn: false };
    const { promise, resolve } = Promise.withResolvers<string>();
    const { watch, onDifferentPerson, shown } = openTab(
      () => promise,
      () => pause.isOn,
    );
    watch.see("user_a");
    watch.hide();

    const checking = watch.check();
    pause.isOn = true;
    resolve("user_b");
    await checking;
    const calledWhilePaused = onDifferentPerson.mock.calls.length;
    pause.isOn = false;
    await watch.check();

    expect(calledWhilePaused).toBe(0);
    expect(shown).toEqual([]);
    expect(onDifferentPerson).toHaveBeenCalledOnce();
  });

  it("最初の取得に失敗した後で誰か分かったら、先に読んだ内容を取り直させる", async () => {
    const { watch, onIdentifiedLate } = openTab(async () => "user_b");
    watch.miss();
    watch.hide();

    await watch.check();
    watch.see("user_b");

    expect(onIdentifiedLate).toHaveBeenCalledOnce();
  });

  it("最初の取得で誰か分かったときは、内容を取り直させない", () => {
    const { watch, onIdentifiedLate } = openTab(async () => "user_a");

    watch.see("user_a");

    expect(onIdentifiedLate).not.toHaveBeenCalled();
  });

  it("元の人のままだと確認できたことを、誰なのかと一緒に伝える", async () => {
    const { watch, onSamePerson } = openTab(async () => "user_a");
    watch.see("user_a");
    watch.hide();

    await watch.check();

    expect(onSamePerson).toHaveBeenCalledExactlyOnceWith("user_a");
  });

  it("別の人だったときは、元の人のままだとは伝えない", async () => {
    const { watch, onSamePerson } = openTab(async () => "user_b");
    watch.see("user_a");
    watch.hide();

    await watch.check();

    expect(onSamePerson).not.toHaveBeenCalled();
  });
});
