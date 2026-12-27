"use client";

import { authClient } from "./auth-client";
import { AUTH_MOCKING } from "./mocking";
import type { SignInFlow } from "./sign-in-flow";
import { createSignInFlow } from "./sign-in-requests";

const mockSignInFlow: SignInFlow = {
  signInWithPasskey: async () => ({ ok: true }),
  sendCode: async () => ({ ok: true }),
  signInWithCode: async () => ({ ok: true }),
};

const signInFlow = AUTH_MOCKING ? mockSignInFlow : createSignInFlow(authClient);

export const useSignInFlow = (): SignInFlow => signInFlow;
