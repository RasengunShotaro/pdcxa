"use client";

import { toast } from "sonner";
import { useSignOut } from "@/lib/auth/use-sign-out";
import { 本人と確認できない人のログアウト } from "../forced-sign-out";

export const useSignOutUnverifiedUser = (): (() => void) => {
  const { signOut } = useSignOut();

  const signOutUnverifiedUser = async () => {
    const status = await 本人と確認できない人のログアウト.run(signOut);
    if (status === "none") {
      toast.warning(
        "本人確認ができなかったため、ログアウトしました。もう一度ログインしてください。",
      );
    }
    if (status === "failed") {
      toast.error("ログアウトできませんでした");
    }
  };

  return () => void signOutUnverifiedUser();
};
