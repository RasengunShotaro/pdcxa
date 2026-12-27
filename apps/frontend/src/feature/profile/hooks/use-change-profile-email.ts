"use client";

import type { RunWithReverification } from "@/feature/reverification/hooks/use-reverification";
import { 再確認を挟む } from "@/feature/reverification/reverification";
import { type ChangeEmail, useChangeEmail } from "@/lib/auth/use-change-email";
import { useRefreshUserDisplay } from "./use-refresh-user-display";

interface UseChangeProfileEmailInput {
  readonly currentEmail: string | null;
  readonly run: RunWithReverification;
}

export const useChangeProfileEmail = ({
  currentEmail,
  run,
}: UseChangeProfileEmailInput): ChangeEmail => {
  const { startChange, confirmChange } = useChangeEmail({ currentEmail });
  const refreshUserDisplay = useRefreshUserDisplay();

  return {
    startChange: (email) =>
      再確認を挟む({ run, 操作: () => startChange(email) }),
    confirmChange: async (input) => {
      const result = await 再確認を挟む({
        run,
        操作: () => confirmChange(input),
      });
      if (result.ok) {
        await refreshUserDisplay();
      }
      return result;
    },
  };
};
