import { Effect, Result } from "effect";
import { describe, expect, it } from "vitest";
import { MailSendError } from "#/domain/errors";
import { 通知先を用意する } from "./notify-address";

const 通知先の結果 = (address: string | undefined) =>
  Effect.runPromise(Effect.result(通知先を用意する(address).通知先));

describe("通知先を用意する", () => {
  it("設定された通知先を、前後の空白を除いて返す", async () => {
    expect(await 通知先の結果(" staff@example.com\n")).toEqual(
      Result.succeed("staff@example.com"),
    );
  });

  it.each([undefined, "", "  "])(
    "設定が %o なら、使うときに、足りない設定の名前を添えて失敗する",
    async (address) => {
      expect(await 通知先の結果(address)).toEqual(
        Result.fail(
          new MailSendError({
            message: "SUPPORT_NOTIFY_ADDRESS が設定されていない",
          }),
        ),
      );
    },
  );
});
