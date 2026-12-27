import { beforeEach, describe, expect, it } from "vitest";
import { パスキーの印 } from "@/lib/auth/passkey-mark";
import { type AddPasskeyResult, 追加した端末に印を残す } from "./add-passkey";

const addWith = (result: AddPasskeyResult) =>
  追加した端末に印を残す(async () => result)("Mac の Chrome");

describe("パスキーを使ったことがある端末の記録", () => {
  beforeEach(() => パスキーの印.消す());

  it.each<AddPasskeyResult>([
    { ok: true },
    { ok: false, reason: "alreadyRegistered" },
  ])(
    "パスキーがあると分かった端末を記録し、結果はそのまま返す: %o",
    async (result) => {
      const returned = await addWith(result);

      expect(パスキーの印.ある()).toBe(true);
      expect(returned).toEqual(result);
    },
  );

  it.each(["cancelled", "notFresh", "unknown"] as const)(
    "追加できなかった端末は記録しない: %s",
    async (reason) => {
      await addWith({ ok: false, reason });

      expect(パスキーの印.ある()).toBe(false);
    },
  );
});
