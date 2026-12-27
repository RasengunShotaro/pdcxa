"use client";

import { AUTH_MOCKING } from "./mocking";
import type { SignInFlow } from "./sign-in-flow";

const mockSignInFlow: SignInFlow = {
  signInWithPasskey: async () => ({ ok: true }),
  sendCode: async () => ({ ok: true }),
  signInWithCode: async () => ({ ok: true }),
};

const disconnectedSignInFlow: SignInFlow = {
  signInWithPasskey: async () => ({ ok: false }),
  sendCode: async () => ({ ok: false, reason: "unknown" }),
  signInWithCode: async () => ({ ok: false, reason: "unknown" }),
};

export const useSignInFlow = (): SignInFlow =>
  AUTH_MOCKING ? mockSignInFlow : disconnectedSignInFlow;
