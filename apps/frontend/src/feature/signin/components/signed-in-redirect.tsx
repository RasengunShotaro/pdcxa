"use client";

import { useEffect, useEffectEvent } from "react";
import { AUTH_MOCKING } from "@/lib/auth/mocking";
import {
  type FetchSignedInUserId,
  fetchSignedInUserId as fetchFromServer,
} from "@/lib/auth/signed-in-user-id";
import {
  type LoadPage,
  loadPage as loadFromServer,
} from "@/lib/navigation/load-page";
import { useMoveToApp } from "../hooks/use-move-to-app";

interface SignedInRedirectProps {
  fetchSignedInUserId?: FetchSignedInUserId;
  loadPage?: LoadPage;
}

const connectedFetch: FetchSignedInUserId = AUTH_MOCKING
  ? async () => null
  : fetchFromServer;

export function SignedInRedirect({
  fetchSignedInUserId = connectedFetch,
  loadPage = loadFromServer,
}: SignedInRedirectProps) {
  const { moveToApp } = useMoveToApp({ history: "replace", loadPage });
  const moveSignedInUser = useEffectEvent(moveToApp);

  useEffect(() => {
    let isCurrent = true;
    const redirectSignedInUser = async () => {
      const userId = await fetchSignedInUserId().catch(() => null);
      if (isCurrent && userId !== null) {
        moveSignedInUser();
      }
    };
    redirectSignedInUser();
    return () => {
      isCurrent = false;
    };
  }, [fetchSignedInUserId]);

  return null;
}
