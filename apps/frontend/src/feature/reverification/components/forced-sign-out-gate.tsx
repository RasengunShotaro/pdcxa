"use client";

import { useEffect, useEffectEvent, useSyncExternalStore } from "react";
import {
  type ForcedSignOutStatus,
  ログアウトの途中の印のキー,
  本人と確認できない人のログアウト,
} from "../forced-sign-out";
import { useSignOutUnverifiedUser } from "../hooks/use-sign-out-unverified-user";
import {
  type FetchSignedInUserId,
  useSignedInUserId,
} from "../hooks/use-signed-in-user-id";
import { 開いている本人確認 } from "../open-reverification";
import { ForcedSignOutDialog } from "./forced-sign-out-dialog";

interface ForcedSignOutGateProps {
  fetchSignedInUserId?: FetchSignedInUserId;
  reloadPage?: () => void;
}

const サーバーでの状態 = (): ForcedSignOutStatus => "none";

const reloadFromServer = () => window.location.reload();

export function ForcedSignOutGate({
  fetchSignedInUserId,
  reloadPage = reloadFromServer,
}: ForcedSignOutGateProps) {
  const connected = useSignedInUserId();
  const { retry, resume } = useSignOutUnverifiedUser();
  const status = useSyncExternalStore(
    本人と確認できない人のログアウト.subscribe,
    本人と確認できない人のログアウト.read,
    サーバーでの状態,
  );
  const confirmCurrentUser = useEffectEvent(() =>
    resume(fetchSignedInUserId ?? connected.fetchSignedInUserId),
  );
  const resumeUnfinished = useEffectEvent(() => {
    if (本人と確認できない人のログアウト.releaseIfDoneElsewhere()) {
      reloadPage();
      return;
    }
    if (!開いている本人確認.isOpen()) {
      confirmCurrentUser();
    }
  });
  const followOtherTabs = useEffectEvent((event: StorageEvent) => {
    if (
      event.key === ログアウトの途中の印のキー &&
      本人と確認できない人のログアウト.syncWithOtherTabs() === "released"
    ) {
      reloadPage();
    }
  });

  useEffect(() => {
    resumeUnfinished();
    const listener = (event: StorageEvent) => followOtherTabs(event);
    window.addEventListener("storage", listener);
    const unsubscribe = 開いている本人確認.subscribeClosed(() =>
      confirmCurrentUser(),
    );
    return () => {
      window.removeEventListener("storage", listener);
      unsubscribe();
    };
  }, []);

  return (
    <ForcedSignOutDialog
      onReload={reloadPage}
      onRetry={retry}
      status={status}
    />
  );
}
