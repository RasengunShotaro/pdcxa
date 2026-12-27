export type ForcedSignOutStatus = "none" | "signingOut" | "failed";

export interface ForcedSignOut {
  readonly read: () => ForcedSignOutStatus;
  readonly subscribe: (listener: () => void) => () => void;
  readonly run: (signOut: () => Promise<void>) => Promise<ForcedSignOutStatus>;
}

export const createForcedSignOut = (): ForcedSignOut => {
  const listeners = new Set<() => void>();
  let status: ForcedSignOutStatus = "none";

  const moveTo = (next: ForcedSignOutStatus): ForcedSignOutStatus => {
    status = next;
    for (const listener of listeners) {
      listener();
    }
    return next;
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
      moveTo("signingOut");
      try {
        await signOut();
        return moveTo("none");
      } catch {
        return moveTo("failed");
      }
    },
  };
};

export const 本人と確認できない人のログアウト = createForcedSignOut();
