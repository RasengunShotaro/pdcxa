import { createStoredValue, type StoredValue } from "@/lib/browser-storage";

export type ForcedSignOutStatus = "none" | "signingOut" | "failed";

export interface ForcedSignOut {
  readonly read: () => ForcedSignOutStatus;
  readonly subscribe: (listener: () => void) => () => void;
  readonly run: (signOut: () => Promise<void>) => Promise<ForcedSignOutStatus>;
  readonly needsResume: () => boolean;
  readonly reset: () => void;
}

export const createForcedSignOut = (unfinished: StoredValue): ForcedSignOut => {
  const listeners = new Set<() => void>();
  let status: ForcedSignOutStatus = "none";

  const moveTo = (next: ForcedSignOutStatus): ForcedSignOutStatus => {
    status = next;
    for (const listener of listeners) {
      listener();
    }
    return next;
  };

  const release = (): ForcedSignOutStatus => {
    unfinished.remove();
    return moveTo("none");
  };

  return {
    read: () => status,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    run: async (signOut) => {
      if (status === "signingOut") {
        return status;
      }
      unfinished.write("1");
      moveTo("signingOut");
      try {
        await signOut();
        return release();
      } catch {
        return moveTo("failed");
      }
    },
    needsResume: () => status === "none" && unfinished.read() !== null,
    reset: () => {
      release();
    },
  };
};

export const ログアウトの途中の印 = createStoredValue({
  kind: "sessionStorage",
  key: "pdcxa.forced-sign-out",
});

export const 本人と確認できない人のログアウト = createForcedSignOut(
  ログアウトの途中の印,
);
