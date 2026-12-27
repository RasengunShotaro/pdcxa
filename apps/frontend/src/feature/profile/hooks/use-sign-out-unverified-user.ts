"use client";

import { toast } from "sonner";
import { useSignOut } from "@/lib/auth/use-sign-out";

export const useSignOutUnverifiedUser = (): (() => Promise<void>) => {
  const { signOut } = useSignOut();

  return async () => {
    try {
      await signOut();
      toast.warning(
        "本人確認ができなかったため、ログアウトしました。もう一度ログインしてください。",
      );
    } catch {
      toast.error(
        "ログアウトできませんでした。ページを再読み込みして、もう一度ログアウトしてください。",
      );
    }
  };
};
