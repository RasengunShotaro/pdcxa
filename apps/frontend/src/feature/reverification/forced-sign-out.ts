import { createStoredValue, type StoredValue } from "@/lib/browser-storage";

export type ForcedSignOutStatus =
  | "none"
  | "signingOut"
  | "failed"
  | "needsSignOut"
  | "unconfirmed";

export type ForcedSignOutOutcome =
  | "signedOut"
  | "failed"
  | "released"
  | "stopped"
  | "skipped";

export type OtherTabsChange = "stopped" | "released" | "unchanged";

type SignOut = () => Promise<void>;

interface StartInput {
  readonly userId: string | null;
  readonly signOut: SignOut;
}

interface ResumeInput {
  readonly signOut: SignOut;
  readonly fetchUserId: () => Promise<string | null>;
}

export interface ForcedSignOut {
  readonly read: () => ForcedSignOutStatus;
  readonly subscribe: (listener: () => void) => () => void;
  readonly start: (input: StartInput) => Promise<ForcedSignOutOutcome>;
  readonly retry: (signOut: SignOut) => Promise<ForcedSignOutOutcome>;
  readonly needsResume: () => boolean;
  readonly resume: (input: ResumeInput) => Promise<ForcedSignOutOutcome>;
  readonly syncWithOtherTabs: () => OtherTabsChange;
  readonly releaseIfDoneElsewhere: () => boolean;
  readonly reset: () => void;
}

const UNKNOWN_USER = "";

export const createForcedSignOut = (unfinished: StoredValue): ForcedSignOut => {
  const listeners = new Set<() => void>();
  let status: ForcedSignOutStatus = "none";
  let releaseCount = 0;
  let wasStored = false;

  const readUnfinished = (): string | null => {
    const userId = unfinished.read();
    wasStored ||= userId !== null;
    return userId;
  };

  const moveTo = (next: ForcedSignOutStatus): void => {
    status = next;
    for (const listener of listeners) {
      listener();
    }
  };

  const release = (): void => {
    releaseCount += 1;
    wasStored = false;
    moveTo("none");
  };

  const reset = (): void => {
    unfinished.remove();
    release();
  };

  const signOutUntilReleased = async (
    signOut: SignOut,
  ): Promise<ForcedSignOutOutcome> => {
    const startedAt = releaseCount;
    const isSignedOut = await signOut().then(
      () => true,
      () => false,
    );
    if (releaseCount !== startedAt) {
      return "released";
    }
    if (!isSignedOut) {
      moveTo("failed");
      return "failed";
    }
    reset();
    return "signedOut";
  };

  const retry = async (signOut: SignOut): Promise<ForcedSignOutOutcome> => {
    if (status === "signingOut") {
      return "skipped";
    }
    moveTo("signingOut");
    return signOutUntilReleased(signOut);
  };

  const needsResume = (): boolean =>
    status === "none" && readUnfinished() !== null;

  return {
    read: () => status,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    start: async ({ userId, signOut }) => {
      if (status === "signingOut") {
        return "skipped";
      }
      unfinished.write(userId ?? UNKNOWN_USER);
      readUnfinished();
      return retry(signOut);
    },
    retry,
    needsResume,
    resume: async ({ signOut, fetchUserId }) => {
      if (!needsResume()) {
        return "skipped";
      }
      const unverifiedUserId = unfinished.read();
      if (unverifiedUserId === UNKNOWN_USER) {
        moveTo("needsSignOut");
        return "stopped";
      }
      const startedAt = releaseCount;
      moveTo("signingOut");
      const current = await fetchUserId().then(
        (userId) => ({ isKnown: true, userId }),
        () => ({ isKnown: false, userId: null }),
      );
      if (releaseCount !== startedAt) {
        return "released";
      }
      if (!current.isKnown) {
        moveTo("unconfirmed");
        return "stopped";
      }
      if (current.userId !== null && current.userId !== unverifiedUserId) {
        reset();
        return "released";
      }
      return signOutUntilReleased(signOut);
    },
    syncWithOtherTabs: () => {
      if (needsResume()) {
        moveTo("needsSignOut");
        return "stopped";
      }
      if (status !== "none" && unfinished.read() === null) {
        release();
        return "released";
      }
      return "unchanged";
    },
    releaseIfDoneElsewhere: () => {
      if (status === "none" || !wasStored || readUnfinished() !== null) {
        return false;
      }
      release();
      return true;
    },
    reset,
  };
};

export const ログアウトの途中の印のキー = "pdcxa.forced-sign-out";

export const ログアウトの途中の印 = createStoredValue({
  kind: "localStorage",
  key: ログアウトの途中の印のキー,
});

export const 本人と確認できない人のログアウト = createForcedSignOut(
  ログアウトの途中の印,
);
