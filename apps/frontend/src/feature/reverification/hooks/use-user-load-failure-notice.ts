"use client";

import { useEffect, useEffectEvent } from "react";
import { toast } from "sonner";
import type { CurrentUserState } from "@/lib/auth/current-user-state";
import { 画面の中で伝えている自分の情報の失敗 } from "@/lib/auth/shown-load-failure";

interface UserLoadFailureNoticeInput {
  readonly status: CurrentUserState["status"];
  readonly retry: () => void;
}

const NOTICE_ID = "user-load-failure";

export const useUserLoadFailureNotice = ({
  status,
  retry,
}: UserLoadFailureNoticeInput): void => {
  const retryLatest = useEffectEvent(retry);

  useEffect(() => {
    if (status !== "failed") {
      return;
    }
    const showUnlessTold = () => {
      if (画面の中で伝えている自分の情報の失敗.isShown()) {
        toast.dismiss(NOTICE_ID);
        return;
      }
      toast.warning(
        "アカウントの情報を読み込めませんでした。いいねや保存をするには、再試行してください。",
        {
          id: NOTICE_ID,
          duration: Number.POSITIVE_INFINITY,
          action: { label: "再試行", onClick: () => retryLatest() },
        },
      );
    };
    showUnlessTold();
    const unsubscribe =
      画面の中で伝えている自分の情報の失敗.subscribe(showUnlessTold);
    return () => {
      unsubscribe();
      toast.dismiss(NOTICE_ID);
    };
  }, [status]);
};
