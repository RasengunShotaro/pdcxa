"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { loadPage } from "../navigation/load-page";
import { createSingleFlight } from "../single-flight";
import { authClient } from "./auth-client";
import { AUTH_MOCKING } from "./mocking";
import { SIGN_IN_PATH } from "./page-access";
import { createEndSession, signOutAndLeave } from "./sign-out";

export interface SignOut {
  signOut: () => Promise<void>;
}

const SIGN_OUT_TIMEOUT_MS = 10_000;

const endSession = createEndSession({
  client: authClient,
  timeoutMs: SIGN_OUT_TIMEOUT_MS,
});

const signOutOnce = createSingleFlight();
const signOutWithNoticeOnce = createSingleFlight();

const useMockSignOut = (): SignOut => {
  const router = useRouter();
  return {
    signOut: async () => {
      router.push(SIGN_IN_PATH);
    },
  };
};

const useConnectedSignOut = (): SignOut => {
  const router = useRouter();
  const queryClient = useQueryClient();
  return {
    signOut: () =>
      signOutOnce(() =>
        signOutAndLeave({
          endSession,
          clearCache: () => queryClient.clear(),
          goToSignIn: () => router.push(SIGN_IN_PATH),
          hasArrived: () => window.location.pathname === SIGN_IN_PATH,
          loadSignIn: () => loadPage(SIGN_IN_PATH),
        }),
      ),
  };
};

export const useSignOut: () => SignOut = AUTH_MOCKING
  ? useMockSignOut
  : useConnectedSignOut;

export const useSignOutWithNotice = (): SignOut => {
  const { signOut } = useSignOut();
  return {
    signOut: () =>
      signOutWithNoticeOnce(() =>
        signOut().catch(() => {
          toast.error("ログアウトできませんでした");
        }),
      ),
  };
};
