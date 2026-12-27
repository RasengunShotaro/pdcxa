"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createArrivalWatch } from "@/lib/navigation/arrival-watch";
import type { LoadPage } from "@/lib/navigation/load-page";
import { ENTER_APP_TIMING } from "../transition/enter-app-plan";

const APP_PATH = "/";

interface UseMoveToAppInput {
  readonly history: "push" | "replace";
  readonly loadPage: LoadPage;
}

interface MoveToApp {
  readonly isMoving: boolean;
  readonly moveToApp: () => void;
}

export const useMoveToApp = ({
  history,
  loadPage,
}: UseMoveToAppInput): MoveToApp => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isRouting, startRouting] = useTransition();
  const [isReloading, setIsReloading] = useState(false);
  const [watch] = useState(() =>
    createArrivalWatch({
      hasArrived: () => window.location.pathname === APP_PATH,
      loadPage: () => {
        setIsReloading(true);
        loadPage(APP_PATH);
      },
      limitMs: ENTER_APP_TIMING.waitLimit,
    }),
  );

  useEffect(() => {
    if (!isRouting) {
      return;
    }
    return () => watch.settle();
  }, [isRouting, watch]);

  return {
    isMoving: isRouting || isReloading,
    moveToApp: () => {
      queryClient.clear();
      watch.start();
      startRouting(() => router[history](APP_PATH));
    },
  };
};
