"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => undefined;

const assumeSupported = (): boolean => true;

export const isPasskeySupported = (): boolean =>
  typeof window.PublicKeyCredential === "function";

export const usePasskeySupport = (): boolean =>
  useSyncExternalStore(subscribe, isPasskeySupported, assumeSupported);
