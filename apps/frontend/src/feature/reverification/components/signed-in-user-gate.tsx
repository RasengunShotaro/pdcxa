"use client";

import { useEffect, useEffectEvent, useState } from "react";
import {
  createSignedInUserWatch,
  type FetchUser,
} from "@/lib/auth/signed-in-user-watch";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { useFetchLatestUser } from "@/lib/auth/use-fetch-latest-user";
import { 本人と確認できない人のログアウト } from "../forced-sign-out";

interface SignedInUserGateProps {
  fetchUser?: FetchUser;
  reloadPage?: () => void;
  intervalMs?: number;
}

const CHECK_INTERVAL_MS = 10_000;

const reloadFromServer = () => window.location.reload();

export function SignedInUserGate({
  fetchUser,
  reloadPage = reloadFromServer,
  intervalMs = CHECK_INTERVAL_MS,
}: SignedInUserGateProps) {
  const { user } = useCurrentUser();
  const fetchLatestUser = useFetchLatestUser();
  const [watch] = useState(() =>
    createSignedInUserWatch({
      fetchUser: fetchUser ?? fetchLatestUser,
      reloadPage: () => {
        if (本人と確認できない人のログアウト.read() === "none") {
          reloadPage();
        }
      },
      intervalMs,
    }),
  );
  const userId = user?.id ?? null;
  const followVisibility = useEffectEvent(() => {
    if (document.visibilityState === "hidden") {
      watch.leave();
    } else {
      void watch.check();
    }
  });

  useEffect(() => {
    watch.see(userId);
  }, [watch, userId]);

  useEffect(() => {
    const onVisibilityChange = () => followVisibility();
    const onFocus = () => void watch.check();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onFocus);
    window.addEventListener("blur", watch.leave);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("blur", watch.leave);
      watch.stop();
    };
  }, [watch]);

  return null;
}
