"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => undefined;

export const usePasskeySupport = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => typeof window.PublicKeyCredential === "function",
    () => true,
  );
