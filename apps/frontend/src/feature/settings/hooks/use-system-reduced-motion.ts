"use client";

import { useSyncExternalStore } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const 端末の設定の変更を待つ = (onChange: () => void): (() => void) => {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

const 端末で動きを減らしているか = (): boolean =>
  window.matchMedia(REDUCED_MOTION_QUERY).matches;

const サーバーでの値 = (): boolean => false;

export function useSystemReducedMotion(): boolean {
  return useSyncExternalStore(
    端末の設定の変更を待つ,
    端末で動きを減らしているか,
    サーバーでの値,
  );
}
