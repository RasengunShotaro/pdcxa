import { describe, expect, it, vi } from "vitest";
import {
  再確認した人を見分ける,
  再確認してから実行する,
  再確認を挟む,
  再送までの残り秒数,
} from "./reverification";

type SaveResult = "saved" | "notFresh";

const anOperation = (...results: readonly SaveResult[]) => {
  const remaining = [...results];
  return vi.fn(async (): Promise<SaveResult> => remaining.shift() ?? "saved");
};

const 再確認が要るか = (result: SaveResult) => result === "notFresh";

describe("本人の再確認を挟んだ操作", () => {
  it("再確認が要らないときは、確認を求めずに 1 回だけ実行する", async () => {
    const 操作 = anOperation("saved");
    const 再確認する = vi.fn(async () => "done" as const);

    const result = await 再確認してから実行する({
      操作,
      再確認が要るか,
      再確認する,
    });

    expect(result).toBe("saved");
    expect(操作).toHaveBeenCalledTimes(1);
    expect(再確認する).not.toHaveBeenCalled();
  });

  it("再確認が済むと、止まっていた操作をもう 1 回だけ実行する", async () => {
    const 操作 = anOperation("notFresh", "saved");

    const result = await 再確認してから実行する({
      操作,
      再確認が要るか,
      再確認する: async () => "done",
    });

    expect(result).toBe("saved");
    expect(操作).toHaveBeenCalledTimes(2);
  });

  it("再確認の後も確認を求められたら、繰り返さずに終わる", async () => {
    const 操作 = anOperation("notFresh", "notFresh", "saved");
    const 再確認する = vi.fn(async () => "done" as const);

    const result = await 再確認してから実行する({
      操作,
      再確認が要るか,
      再確認する,
    });

    expect(result).toBe("notFresh");
    expect(操作).toHaveBeenCalledTimes(2);
    expect(再確認する).toHaveBeenCalledTimes(1);
  });

  it.each(["cancelled", "different-user"] as const)(
    "再確認の結果が %s なら、操作をやり直さない",
    async (outcome) => {
      const 操作 = anOperation("notFresh", "saved");

      const result = await 再確認してから実行する({
        操作,
        再確認が要るか,
        再確認する: async () => outcome,
      });

      expect(result).toBe(outcome);
      expect(操作).toHaveBeenCalledTimes(1);
    },
  );
});

describe("失敗の理由を返す操作への再確認", () => {
  it("ログインが古いと断られたときだけ、確認を求める", async () => {
    const 再確認する = vi.fn(async () => "done" as const);

    const result = await 再確認を挟む({
      run: (input) => 再確認してから実行する({ ...input, 再確認する }),
      操作: async () => ({ ok: false, reason: "taken" }),
    });

    expect(result).toEqual({ ok: false, reason: "taken" });
    expect(再確認する).not.toHaveBeenCalled();
  });

  it("確認が済まなければ、中断したと伝える", async () => {
    const result = await 再確認を挟む({
      run: (input) =>
        再確認してから実行する({
          ...input,
          再確認する: async () => "cancelled",
        }),
      操作: async () => ({ ok: false, reason: "notFresh" }),
    });

    expect(result).toEqual({ ok: false, reason: "reverificationStopped" });
  });
});

describe("再確認した人の見分け", () => {
  it("操作を始めた人と同じなら本人とする", () => {
    expect(
      再確認した人を見分ける({
        操作を始めた人のID: "user_a",
        再確認した人のID: "user_a",
      }),
    ).toBe("same");
  });

  it("操作を始めた人と違えば別の人とする", () => {
    expect(
      再確認した人を見分ける({
        操作を始めた人のID: "user_a",
        再確認した人のID: "user_b",
      }),
    ).toBe("different");
  });

  it("誰か分からないときは、本人とも別の人とも決めつけない", () => {
    expect(
      再確認した人を見分ける({
        操作を始めた人のID: "user_a",
        再確認した人のID: null,
      }),
    ).toBe("unknown");
  });
});

describe("コードを再送できるまでの時間", () => {
  it("送った直後は 30 秒待つ", () => {
    expect(再送までの残り秒数({ 送った時刻: 1_000, 今: 1_000 })).toBe(30);
  });

  it("1 秒に満たない残りは 1 秒と数える", () => {
    expect(再送までの残り秒数({ 送った時刻: 0, 今: 29_500 })).toBe(1);
  });

  it("30 秒たてば待たずに送れる", () => {
    expect(再送までの残り秒数({ 送った時刻: 0, 今: 30_000 })).toBe(0);
  });

  it("長く放置しても負の時間にならない", () => {
    expect(再送までの残り秒数({ 送った時刻: 0, 今: 90_000 })).toBe(0);
  });
});
