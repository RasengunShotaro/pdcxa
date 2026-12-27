"use client";

import { useEffect, useEffectEvent, useSyncExternalStore } from "react";
import {
  type ForcedSignOutStatus,
  本人と確認できない人のログアウト,
} from "../forced-sign-out";
import { useSignOutUnverifiedUser } from "../hooks/use-sign-out-unverified-user";
import { ForcedSignOutDialog } from "./forced-sign-out-dialog";

const サーバーでの状態 = (): ForcedSignOutStatus => "none";

export function ForcedSignOutGate() {
  const signOutUnverifiedUser = useSignOutUnverifiedUser();
  const status = useSyncExternalStore(
    本人と確認できない人のログアウト.subscribe,
    本人と確認できない人のログアウト.read,
    サーバーでの状態,
  );
  const resume = useEffectEvent(signOutUnverifiedUser);

  useEffect(() => {
    if (本人と確認できない人のログアウト.needsResume()) {
      resume();
    }
  }, []);

  return (
    <ForcedSignOutDialog onRetry={signOutUnverifiedUser} status={status} />
  );
}
