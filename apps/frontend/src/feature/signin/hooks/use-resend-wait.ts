"use client";

import { useEffect, useState } from "react";
import { 再送までの残り秒数を求める } from "../resend-wait";

export const useResendWait = (sentAt: number): number => {
  const [now, setNow] = useState(() => Date.now());
  const remaining = 再送までの残り秒数を求める({ sentAt, now });
  const isWaiting = remaining > 0;

  useEffect(() => {
    if (!isWaiting) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isWaiting]);

  return remaining;
};
