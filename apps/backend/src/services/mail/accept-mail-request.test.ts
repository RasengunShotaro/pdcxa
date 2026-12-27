import { Effect, Layer, Result } from "effect";
import { TestClock } from "effect/testing";
import { describe, expect, expectTypeOf, it } from "vitest";
import { TooManyMailRequestsError } from "#/domain/errors";
import { MailLedger } from "#/domain/mail/ledger";
import type { 送信の要求の種類 } from "#/domain/mail/sender";
import { メールの要求を受け付ける } from "./accept-mail-request";

const 今 = new Date("2027-01-10T10:00:00Z");

const 台帳の代わり = ({ 上限の内か }: { 上限の内か: boolean }) => {
  const 上限つきの記録: unknown[] = [];
  const 上限なしの記録: unknown[] = [];
  const layer = Layer.mock(MailLedger, {
    上限の内なら要求を記録する: (params) => {
      上限つきの記録.push(params);
      return Effect.succeed(上限の内か);
    },
    要求を記録する: (params) => {
      上限なしの記録.push(params);
      return Effect.void;
    },
  });
  return { layer, 上限つきの記録, 上限なしの記録 };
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
  it("そろえたメールアドレスで、窓口を除く 1 時間前からの要求が、組で 5 回・宛先で 20 回の内なら記録する", async () => {
    const { layer, 上限つきの記録 } = 台帳の代わり({ 上限の内か: true });

    const result = await 受け付けた結果(layer);

    expect(result).toEqual(Result.succeed(undefined));
    expect(上限つきの記録).toEqual([
      {
        address: "taro@example.com",
        source: "203.0.113.1",
        kind: "sign-in",
        now: 今,
        since: new Date("2027-01-10T09:00:00Z"),
        数える種類: ["invitation", "sign-in", "change-email", "email-changed"],
        上限: { 同じ組: 5, 同じ宛先: 20 },
      },
    ]);
  });

  it("上限に達していたら断る", async () => {
    const { layer, 上限なしの記録 } = 台帳の代わり({ 上限の内か: false });

    const result = await 受け付けた結果(layer);

    expect(result).toEqual(
      Result.fail(new TooManyMailRequestsError({ kind: "sign-in" })),
    );
    expect(上限なしの記録).toEqual([]);
  });

  it("アドレスが変わったことの通知は、上限に達していても記録する", async () => {
    const { layer, 上限なしの記録 } = 台帳の代わり({ 上限の内か: false });

    await 受け付けた結果(layer, "email-changed");

    expect(上限なしの記録).toEqual([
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
