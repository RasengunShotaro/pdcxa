"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AUTH_MOCKING } from "@/lib/auth/mocking";
import {
  type FetchSignedInUserId,
  fetchSignedInUserId as fetchFromServer,
} from "@/lib/auth/signed-in-user-id";

interface SignedInRedirectProps {
  fetchSignedInUserId?: FetchSignedInUserId;
}

const connectedFetch: FetchSignedInUserId = AUTH_MOCKING
  ? async () => null
  : fetchFromServer;

export function SignedInRedirect({
  fetchSignedInUserId = connectedFetch,
}: SignedInRedirectProps) {
  const router = useRouter();

  useEffect(() => {
    let isCurrent = true;
    const redirectSignedInUser = async () => {
      const userId = await fetchSignedInUserId().catch(() => null);
      if (isCurrent && userId !== null) {
        // cookie の有無だけで middleware から転送すると、無効な cookie で / と /signin を往復する
        // react-doctor-disable-next-line react-doctor/nextjs-no-client-side-redirect
        router.replace("/");
      }
    };
    redirectSignedInUser();
    return () => {
      isCurrent = false;
    };
  }, [fetchSignedInUserId, router]);

  return null;
}
