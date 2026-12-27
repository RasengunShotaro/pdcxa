import { Effect, Layer, Logger, Result } from "effect";
import { TestClock } from "effect/testing";
import { describe, expect, it } from "vitest";
import { DatabaseError, MailSendError } from "#/domain/errors";
import { MailLedger } from "#/domain/mail/ledger";
import { MailSender } from "#/domain/mail/sender";
import { メールを送って記録する } from "./send-mail";

const 今 = new Date("2027-01-10T10:00:00Z");

const 送信と台帳の代わり = ({
  送信の結果 = Effect.void,
  記録の結果 = Effect.void,
}: {
  送信の結果?: Effect.Effect<void, MailSendError>;
  記録の結果?: Effect.Effect<void, DatabaseError>;
} = {}) => {
  const 送信済み: unknown[] = [];
  const layer = Layer.mergeAll(
    Layer.succeed(MailSender, { 送る: () => 送信の結果 }),
    Layer.mock(MailLedger, {
      送信済みにする: (params) => {
        送信済み.push(params);
        return 記録の結果;
      },
    }),
  );
  return { layer, 送信済み };
};

const 送った結果 = (layer: Layer.Layer<MailSender | MailLedger>) =>
  Effect.runPromise(
    Effect.gen(function* () {
      yield* TestClock.setTime(今.getTime());
      return yield* Effect.result(
        メールを送って記録する({
          kind: "sign-in",
          to: "taro@example.com",
          code: "482913",
        }),
      );
    }).pipe(Effect.provide([layer, TestClock.layer()])),
  );

describe("メールを送って記録する", () => {
  it("送れたら、宛先と種類と今の時刻で送信済みにする", async () => {
    const { layer, 送信済み } = 送信と台帳の代わり();

    await 送った結果(layer);

    expect(送信済み).toEqual([
      { address: "taro@example.com", kind: "sign-in", now: 今 },
    ]);
  });

  it("送れなければ、送信済みにせずに失敗を返す", async () => {
    const 失敗 = new MailSendError({ message: "送れない" });
    const { layer, 送信済み } = 送信と台帳の代わり({
      送信の結果: Effect.fail(失敗),
    });

    const result = await 送った結果(layer);

    expect(result).toEqual(Result.fail(失敗));
    expect(送信済み).toEqual([]);
  });

  it("送った後の記録に失敗しても、送れたものとして扱う", async () => {
    const { layer } = 送信と台帳の代わり({
      記録の結果: Effect.fail(new DatabaseError({ message: "書けない" })),
    });

    const result = await 送った結果(layer);

    expect(result).toEqual(Result.succeed(undefined));
  });

  it("送った後の記録の失敗は、宛先を伏せてログに残す", async () => {
    const ログ: string[] = [];
    const { layer } = 送信と台帳の代わり({
      記録の結果: Effect.fail(
        new DatabaseError({
          message:
            "Failed query: update mail_requests (taro@example.com)\nparams: taro@example.com",
        }),
      ),
    });

    await 送った結果(
      Layer.merge(
        layer,
        Logger.layer([
          Logger.make(({ message }) => {
            ログ.push(String(message));
          }),
        ]),
      ),
    );

    expect(ログ).toEqual([
      "送ったメールを台帳に記録できない: sign-in Failed query: update mail_requests ([伏せた値])",
    ]);
  });
});
