import { describe, expect, it } from "vitest";
import { 応答の後の受け口を作る } from "./after-response";

const 要求の代わり = () => {
  const 受け取った: Promise<unknown>[] = [];
  return {
    受け取った,
    応答の後に行う: (処理: Promise<unknown>) => {
      受け取った.push(処理);
    },
  };
};

describe("応答の後の受け口を作る", () => {
  it("同時に進む 2 つの要求の処理を、それぞれの要求に渡す", async () => {
    const 受け口 = 応答の後の受け口を作る();
    const 先 = 要求の代わり();
    const 後 = 要求の代わり();
    const 後の要求が渡した = Promise.withResolvers<void>();
    const 先の処理 = Promise.resolve("先");
    const 後の処理 = Promise.resolve("後");

    await Promise.all([
      受け口.要求の中で行う({
        応答の後に行う: 先.応答の後に行う,
        処理: async () => {
          await 後の要求が渡した.promise;
          受け口.渡す(先の処理);
        },
      }),
      受け口.要求の中で行う({
        応答の後に行う: 後.応答の後に行う,
        処理: async () => {
          受け口.渡す(後の処理);
          後の要求が渡した.resolve();
        },
      }),
    ]);

    expect(await Promise.all(先.受け取った)).toEqual(["先"]);
    expect(await Promise.all(後.受け取った)).toEqual(["後"]);
  });

  it("要求の外で渡しても、失敗しない", () => {
    const 受け口 = 応答の後の受け口を作る();

    expect(() => 受け口.渡す(Promise.resolve())).not.toThrow();
  });
});
