"use client";

import type { PasskeySectionProps } from "@/feature/passkey/components/passkey-section";
import { 端末の名前を作る } from "@/feature/passkey/device-name";
import { useAddPasskey } from "@/feature/passkey/hooks/use-add-passkey";
import type { Passkeys } from "@/feature/passkey/hooks/use-passkeys";
import type { RunWithReverification } from "@/feature/reverification/hooks/use-reverification";
import { 再確認を挟む } from "@/feature/reverification/reverification";
import { パスキーの印 } from "@/lib/auth/passkey-mark";

interface UseProfilePasskeysInput {
  readonly passkeys: Passkeys;
  readonly run: RunWithReverification;
}

export const useProfilePasskeys = ({
  passkeys: { list, reload, showAdded, renamePasskey, deletePasskey },
  run,
}: UseProfilePasskeysInput): Omit<PasskeySectionProps, "isSupported"> => {
  const { addPasskey } = useAddPasskey();
  const isLastOne = list.status === "ready" && list.passkeys.length === 1;

  return {
    list,
    createDefaultName: () => 端末の名前を作る(navigator.userAgent),
    onReload: () => void reload(),
    onAdd: async (name) => {
      const result = await 再確認を挟む({
        run,
        操作: () => addPasskey(name),
      });
      if (result.ok) {
        パスキーの印.付ける();
        await showAdded(name);
      }
      return result;
    },
    onRename: (input) =>
      再確認を挟む({ run, 操作: () => renamePasskey(input) }),
    onDelete: async (id) => {
      const result = await 再確認を挟む({
        run,
        操作: () => deletePasskey(id),
      });
      if (result.ok && isLastOne) {
        パスキーの印.消す();
      }
      return result;
    },
  };
};
