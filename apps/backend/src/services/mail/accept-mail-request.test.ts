import { Effect, Layer, Result } from "effect";
import { TestClock } from "effect/testing";
import { describe, expect, expectTypeOf, it } from "vitest";
import { TooManyMailRequestsError } from "#/domain/errors";
import { MailLedger } from "#/domain/mail/ledger";
import type { 送信の要求の種類 } from "#/domain/mail/sender";
import { メールの要求を受け付ける } from "./accept-mail-request";

const 今 = new Date("2027-01-10T10:00:00Z");

const 台帳の代わり = (counts: { 同じ組: number; 同じ宛先: number }) => {
  const 数えた条件: unknown[] = [];
  const 記録: unknown[] = [];
  const layer = Layer.mock(MailLedger, {
    要求を数える: (params) => {
      数えた条件.push(params);
      return Effect.succeed(counts);
    },
    要求を記録する: (params) => {
      記録.push(params);
      return Effect.void;
    },
  });
  return { layer, 数えた条件, 記録 };
};

const 受け付けた結果 = (
  layer: Layer.Layer<MailLedger>,
  kind: 送信の要求の種類 = "sign-in",
) =>
  Effect.runPromise(
    Effect.gen(function* () {
      yield* TestClock.setTime(今.getTime());
      return yield* Effect.result(
        メールの要求を受け付ける({
          address: " Taro@Example.com",
          source: "203.0.113.1",
          kind,
        }),
      );
    }).pipe(Effect.provide([layer, TestClock.layer()])),
  );

describe("メールの要求を受け付ける", () => {
  it("上限内なら、そろえたメールアドレスと今の時刻で記録する", async () => {
    const { layer, 記録 } = 台帳の代わり({ 同じ組: 4, 同じ宛先: 19 });

    await 受け付けた結果(layer);

    expect(記録).toEqual([
      {
        address: "taro@example.com",
        source: "203.0.113.1",
        kind: "sign-in",
        now: 今,
      },
    ]);
  });

  it("窓口への問い合わせを除き、1 時間前からの要求を数える", async () => {
    const { layer, 数えた条件 } = 台帳の代わり({ 同じ組: 0, 同じ宛先: 0 });

    await 受け付けた結果(layer);

    expect(数えた条件).toEqual([
      {
        address: "taro@example.com",
        source: "203.0.113.1",
        since: new Date("2027-01-10T09:00:00Z"),
        kinds: ["invitation", "sign-in", "change-email", "email-changed"],
      },
    ]);
  });

  it.each([
    { 同じ組: 5, 同じ宛先: 5 },
    { 同じ組: 0, 同じ宛先: 20 },
  ])("%o なら、記録せずに断る", async (counts) => {
    const { layer, 記録 } = 台帳の代わり(counts);

    const result = await 受け付けた結果(layer);

    expect(result).toEqual(
      Result.fail(new TooManyMailRequestsError({ kind: "sign-in" })),
    );
    expect(記録).toEqual([]);
  });

  it("アドレスが変わったことの通知は、上限に達していても記録する", async () => {
    const { layer, 記録 } = 台帳の代わり({ 同じ組: 5, 同じ宛先: 20 });

    await 受け付けた結果(layer, "email-changed");

    expect(記録).toEqual([
      {
        address: "taro@example.com",
        source: "203.0.113.1",
        kind: "email-changed",
        now: 今,
      },
    ]);
  });

  it("窓口への問い合わせは、この入口では受け付けない", () => {
    type 受け付ける種類 = Parameters<
      typeof メールの要求を受け付ける
    >[0]["kind"];

    expectTypeOf<受け付ける種類>().toEqualTypeOf<
      "invitation" | "sign-in" | "change-email" | "email-changed"
    >();
    expectTypeOf<TooManyMailRequestsError["kind"]>().toEqualTypeOf<
      | "invitation"
      | "sign-in"
      | "change-email"
      | "email-changed"
      | "support-request"
    >();
  });
});
