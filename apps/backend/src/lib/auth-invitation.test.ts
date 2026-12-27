import { Effect, Layer } from "effect";
import { describe, expect, it } from "vitest";
import { DatabaseError } from "#/domain/errors";
import { InvitationRepository } from "#/domain/invitation/repository";
import { 認証の招待をつなぐ } from "./auth-invitation";

const 続けて失敗する招待 = (失敗する回数: number) => {
  const 書き込み: { id: string; email: string }[] = [];
  const layer = Layer.succeed(InvitationRepository, {
    登録済みのアドレスか: () => Effect.succeed(false),
    前の招待を無効にして保存する: () => Effect.void,
    トークンで招待を探す: () => Effect.succeed(null),
    招待を使用済みにする: ({ id, email }) =>
      Effect.suspend(() => {
        書き込み.push({ id, email });
        return 書き込み.length <= 失敗する回数
          ? Effect.fail(new DatabaseError({ message: "書けない" }))
          : Effect.void;
      }),
  });
  const { 招待を使用済みにする } = 認証の招待をつなぐ((effect) =>
    Effect.runPromise(effect.pipe(Effect.provide(layer))),
  );
  return { 招待を使用済みにする, 書き込み };
};

const 招待 = { id: "invitation-1", email: "hanako@example.com" };

describe("認証の招待をつなぐ", () => {
  it("招待を使用済みにする書き込みが 1 回失敗しても、もう一度書いて使用済みにする", async () => {
    const { 招待を使用済みにする, 書き込み } = 続けて失敗する招待(1);

    await 招待を使用済みにする(招待);

    expect(書き込み).toEqual([招待, 招待]);
  });

  it("2 回続けて書けなければ、それ以上は書かずに失敗を伝える", async () => {
    const { 招待を使用済みにする, 書き込み } = 続けて失敗する招待(9);

    await expect(招待を使用済みにする(招待)).rejects.toThrow("書けない");

    expect(書き込み).toEqual([招待, 招待]);
  });
});
