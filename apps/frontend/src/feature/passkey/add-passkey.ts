import { パスキーの印 } from "@/lib/auth/passkey-mark";

export type AddPasskeyResult =
  | { ok: true }
  | {
      ok: false;
      reason:
        | "cancelled"
        | "alreadyRegistered"
        | "notFresh"
        | "offline"
        | "unknown";
    };

export type AddPasskey = (name: string) => Promise<AddPasskeyResult>;

const この端末にパスキーがある = (result: AddPasskeyResult): boolean =>
  result.ok || result.reason === "alreadyRegistered";

export const 追加した端末に印を残す =
  (addPasskey: AddPasskey): AddPasskey =>
  async (name) => {
    const result = await addPasskey(name);
    if (この端末にパスキーがある(result)) {
      パスキーの印.付ける();
    }
    return result;
  };
