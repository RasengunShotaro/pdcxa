"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { 自分の情報のほかを取り直す } from "@/lib/auth/my-profile-cache";
import {
  createSignedInUserWatch,
  type FetchUser,
} from "@/lib/auth/signed-in-user-watch";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useFetchLatestUser } from "@/lib/auth/use-fetch-latest-user";
import { 本人と確認できない人のログアウト } from "../forced-sign-out";
import { useSignOutUnverifiedUser } from "../hooks/use-sign-out-unverified-user";
import { useUserLoadFailureNotice } from "../hooks/use-user-load-failure-notice";
import { 開いている本人確認 } from "../open-reverification";

interface SignedInUserGateProps {
  fetchUser?: FetchUser;
  reloadPage?: () => void;
  intervalMs?: number;
}

const CHECK_INTERVAL_MS = 10_000;

const reloadFromServer = () => window.location.reload();

const isReverifying = (): boolean =>
  開いている本人確認.isOpen() ||
  本人と確認できない人のログアウト.read() !== "none";

export function SignedInUserGate({
  fetchUser,
  reloadPage = reloadFromServer,
  intervalMs = CHECK_INTERVAL_MS,
}: SignedInUserGateProps) {
  const { state, retry } = useCurrentUserState();
  const queryClient = useQueryClient();
  const fetchLatestUser = useFetchLatestUser();
  const { start: signOutUnverifiedUser } = useSignOutUnverifiedUser();
  const [watch] = useState(() =>
    createSignedInUserWatch({
      fetchUser: fetchUser ?? fetchLatestUser,
      isPaused: isReverifying,
      onDifferentPerson: (userId) => {
        if (本人と確認できない人のログアウト.isExpecting()) {
          signOutUnverifiedUser(userId);
        } else {
          reloadPage();
        }
      },
      onIdentifiedLate: () => void 自分の情報のほかを取り直す(queryClient),
      onSamePerson: 本人と確認できない人のログアウト.confirmUser,
      intervalMs,
    }),
  );
  const { status } = state;
  const userId = state.user?.id;

  useUserLoadFailureNotice({ status, retry });

  useEffect(() => {
    if (status === "failed") {
      watch.miss();
    }
    if (userId !== undefined) {
      watch.see(userId);
    }
  }, [watch, status, userId]);

  useEffect(() => {
    const check = () => void watch.check();
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        watch.hide();
      } else {
        check();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", check);
    window.addEventListener("blur", watch.leave);
    const unsubscribe = 開いている本人確認.subscribeClosed(check);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", check);
      window.removeEventListener("blur", watch.leave);
      unsubscribe();
      watch.stop();
    };
  }, [watch]);

  return null;
}
