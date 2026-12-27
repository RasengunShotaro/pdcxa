import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { 応答の後の預け先 } from "./execution-context";

const 処理を預けるアプリ = (処理: Promise<unknown>) =>
  new Hono().get("/", (c) => {
    応答の後の預け先(c)(処理);
    return c.body(null, 204);
  });

describe("応答の後の預け先", () => {
  it("実行環境があれば、処理が終わるまで待つよう預ける", async () => {
    const 預かった: Promise<unknown>[] = [];
    const 処理 = Promise.resolve("終わった");

    await 処理を預けるアプリ(処理).request("/", undefined, undefined, {
      waitUntil: (promise) => {
        預かった.push(promise);
      },
      passThroughOnException: () => {},
      props: {},
    });

    expect(await Promise.all(預かった)).toEqual(["終わった"]);
  });

  it("実行環境が無くても、失敗せずに応答する", async () => {
    const response = await 処理を預けるアプリ(Promise.resolve()).request("/");

    expect(response.status).toBe(204);
  });
});
