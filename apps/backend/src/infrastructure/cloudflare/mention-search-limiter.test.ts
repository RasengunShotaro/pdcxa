import { Effect, Result } from "effect";
import { describe, expect, it } from "vitest";
import { TooManySearchesError } from "#/domain/errors";
import { メンション候補の検索回数を制限する } from "./mention-search-limiter";

const 検索を1回使う = (params: { rateLimit: RateLimit; userId: string }) =>
  Effect.runPromise(
    Effect.result(
      メンション候補の検索回数を制限する(
        params.rateLimit,
      ).候補の検索を1回分使う(params.userId),
    ),
  );

const 上限に達した人がいる = (userId: string): RateLimit => ({
  limit: async ({ key }) => ({ success: key !== userId }),
});

describe("メンション候補の検索回数を制限する", () => {
  it("上限に達した人の検索を断る", async () => {
    const result = await 検索を1回使う({
      rateLimit: 上限に達した人がいる("user_busy"),
      userId: "user_busy",
    });

    expect(result).toEqual(
      Result.fail(new TooManySearchesError({ userId: "user_busy" })),
    );
  });

  it("ほかの人が上限に達していても検索できる", async () => {
    const result = await 検索を1回使う({
      rateLimit: 上限に達した人がいる("user_busy"),
      userId: "user_calm",
    });

    expect(result).toEqual(Result.succeed(undefined));
  });

  it("回数を確認できないときは検索を止めない", async () => {
    const result = await 検索を1回使う({
      rateLimit: {
        limit: async () => {
          throw new Error("接続できない");
        },
      },
      userId: "user_calm",
    });

    expect(result).toEqual(Result.succeed(undefined));
  });
});
