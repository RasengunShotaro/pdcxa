import { Effect, Layer } from "effect";
import { MailSendError } from "#/domain/errors";
import { SupportNotifyAddress } from "#/domain/support/notify-address";

export const 通知先を用意する = (
  address: string | undefined,
): SupportNotifyAddress["Service"] => {
  const 通知先 = address?.trim();
  return {
    通知先: 通知先
      ? Effect.succeed(通知先)
      : Effect.fail(
          new MailSendError({
            message: "SUPPORT_NOTIFY_ADDRESS が設定されていない",
          }),
        ),
  };
};

export const SupportNotifyAddressLive = Layer.sync(SupportNotifyAddress, () =>
  通知先を用意する(process.env.SUPPORT_NOTIFY_ADDRESS),
);
