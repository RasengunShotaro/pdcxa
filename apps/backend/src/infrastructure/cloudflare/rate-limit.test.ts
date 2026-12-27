import { Effect, Logger } from "effect";
import { describe, expect, it } from "vitest";
import { 回数の内か } from "./rate-limit";

describe("回数の内か", () => {
  it("確かめられないときは通し、理由を、メールアドレスを伏せてログに残す", async () => {
    const 記録: string[] = [];

    const 通すか = await Effect.runPromise(
      回数の内か(() =>
        Promise.reject(new Error("taro@example.com の回数を読めない")),
      ).pipe(
        Effect.provide(
          Logger.layer([
            Logger.make(({ message }) => {
              記録.push(String(message));
            }),
          ]),
        ),
      ),
    );

    expect(通すか).toBe(true);
    expect(記録).toEqual([
      "回数制限を確認できない: [伏せた値] の回数を読めない",
    ]);
  });
});
