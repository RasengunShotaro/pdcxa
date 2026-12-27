"use client";

import { useEffect, useEffectEvent } from "react";
import { toast } from "sonner";
import type { CurrentUserState } from "@/lib/auth/current-user-state";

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
    toast.warning(
      "アカウントの情報を読み込めませんでした。いいねや保存をするには、再試行してください。",
      {
        id: NOTICE_ID,
        duration: Number.POSITIVE_INFINITY,
        action: { label: "再試行", onClick: () => retryLatest() },
      },
    );
    return () => {
      toast.dismiss(NOTICE_ID);
    };
  }, [status]);
};
