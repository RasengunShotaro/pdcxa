import { describe, expect, it } from "vitest";
import { createSingleFlight } from "./single-flight";

describe("createSingleFlight", () => {
  it("終わる前に重ねて頼まれても、1 回しか実行しない", async () => {
    const started: string[] = [];
    const { promise, resolve } = Promise.withResolvers<void>();
    const run = createSingleFlight();
    const task = (name: string) => () => {
      started.push(name);
      return promise;
    };

    const first = run(task("1回目"));
    const second = run(task("2回目"));
    resolve();
    await Promise.all([first, second]);

    expect(started).toEqual(["1回目"]);
  });

  it("失敗して終わった後は、もう一度実行できる", async () => {
    const started: string[] = [];
    const run = createSingleFlight();
    await run(() => Promise.reject(new Error("offline"))).catch(() => null);

    await run(async () => {
      started.push("やり直し");
    });

    expect(started).toEqual(["やり直し"]);
  });
});
