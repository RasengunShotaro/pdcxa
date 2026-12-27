"use client";

import { toast } from "sonner";
import type { FetchSignedInUserId } from "@/lib/auth/signed-in-user-id";
import { useSignOut } from "@/lib/auth/use-sign-out";
import {
  type ForcedSignOutOutcome,
  本人と確認できない人のログアウト,
} from "../forced-sign-out";

interface SignOutUnverifiedUser {
  readonly start: (userId: string | null) => void;
  readonly retry: () => void;
  readonly resume: (fetchUserId: FetchSignedInUserId) => void;
}

const notify = (outcome: ForcedSignOutOutcome): void => {
  if (outcome === "signedOut") {
    toast.warning(
      "本人確認ができなかったため、ログアウトしました。もう一度ログインしてください。",
    );
  }
  if (outcome === "failed") {
    toast.error("ログアウトできませんでした");
  }
};

export const useSignOutUnverifiedUser = (): SignOutUnverifiedUser => {
  const { signOut } = useSignOut();

  return {
    start: (userId) =>
      void 本人と確認できない人のログアウト
        .start({ userId, signOut })
        .then(notify),
    retry: () =>
      void 本人と確認できない人のログアウト.retry(signOut).then(notify),
    resume: (fetchUserId) =>
      void 本人と確認できない人のログアウト
        .resume({ signOut, fetchUserId })
        .then(notify),
  };
};
