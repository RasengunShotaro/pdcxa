"use client";

import { toast } from "sonner";
import { useSignOut } from "@/lib/auth/use-sign-out";

export const useSignOutUnverifiedUser = (): (() => Promise<void>) => {
  const { signOut } = useSignOut();

  return async () => {
    try {
      await signOut();
      toast.warning(
        "ご本人か確認できなかったため、ログアウトしました。もう一度ログインしてください。",
      );
    } catch {
      toast.error(
        "ログアウトできませんでした。画面を開き直して、もう一度ログアウトしてください。",
      );
    }
  };
};
