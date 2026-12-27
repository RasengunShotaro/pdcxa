import { createStoredValue, type StoredValue } from "@/lib/browser-storage";

export type ForcedSignOutStatus =
  | "none"
  | "checking"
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

interface ForcedSignOutStorage {
  readonly unfinished: StoredValue;
  readonly expected: StoredValue;
}

interface StartInput {
  readonly userId: string | null;
  readonly signOut: SignOut;
}

interface CurrentUser {
  readonly isKnown: boolean;
  readonly userId: string | null;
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
  readonly expectUser: (userId: string) => void;
  readonly confirmExpectedUser: () => void;
  readonly confirmUser: (userId: string) => void;
  readonly isExpecting: () => boolean;
  readonly reset: () => void;
}

const UNKNOWN_USER = "";

export const createForcedSignOut = ({
  unfinished,
  expected,
}: ForcedSignOutStorage): ForcedSignOut => {
  const listeners = new Set<() => void>();
  let status: ForcedSignOutStatus = "none";
  let releaseCount = 0;
  let wasStored = false;
  let expectCount = 0;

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
    expected.remove();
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

  const isExpecting = (): boolean => expected.read() !== null;

  const isStoppedElsewhere = (): boolean =>
    status === "none" && readUnfinished() !== null;

  const needsResume = (): boolean =>
    isStoppedElsewhere() || (status === "none" && isExpecting());

  const markUnfinished = (userId: string | null): void => {
    unfinished.write(userId ?? UNKNOWN_USER);
    readUnfinished();
    if (userId !== null) {
      expected.remove();
    }
  };

  const fetchCurrentUser = async (
    fetchUserId: ResumeInput["fetchUserId"],
  ): Promise<CurrentUser | null> => {
    const startedAt = { releaseCount, expectCount };
    const current = await fetchUserId().then(
      (userId) => ({ isKnown: true, userId }),
      () => ({ isKnown: false, userId: null }),
    );
    if (releaseCount !== startedAt.releaseCount) {
      return null;
    }
    return expectCount === startedAt.expectCount
      ? current
      : fetchCurrentUser(fetchUserId);
  };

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
      markUnfinished(userId);
      return retry(signOut);
    },
    retry,
    needsResume,
    resume: async ({ signOut, fetchUserId }) => {
      if (!needsResume()) {
        return "skipped";
      }
      const unverifiedUserId = unfinished.read();
      if (unverifiedUserId === UNKNOWN_USER && !isExpecting()) {
        moveTo("needsSignOut");
        return "stopped";
      }
      const expectedUserId = expected.read();
      moveTo("checking");
      const current = await fetchCurrentUser(fetchUserId);
      if (current === null) {
        return "released";
      }
      if (!current.isKnown) {
        moveTo("unconfirmed");
        return "stopped";
      }
      const isAllowed =
        expectedUserId === null
          ? current.userId !== unverifiedUserId
          : current.userId === expectedUserId;
      if (current.userId !== null && isAllowed) {
        reset();
        return "released";
      }
      markUnfinished(current.userId ?? unverifiedUserId);
      moveTo("signingOut");
      return signOutUntilReleased(signOut);
    },
    syncWithOtherTabs: () => {
      if (isStoppedElsewhere()) {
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
    expectUser: (userId) => {
      expectCount += 1;
      expected.write(userId);
    },
    confirmExpectedUser: expected.remove,
    confirmUser: (userId) => {
      if (expected.read() === userId) {
        expected.remove();
      }
    },
    isExpecting,
    reset,
  };
};

export const ログアウトの途中の印のキー = "pdcxa.forced-sign-out";

export const ログアウトの途中の印 = createStoredValue({
  kind: "localStorage",
  key: ログアウトの途中の印のキー,
});

export const 本人確認の途中の印 = createStoredValue({
  kind: "localStorage",
  key: "pdcxa.reverifying",
});

export const 本人と確認できない人のログアウト = createForcedSignOut({
  unfinished: ログアウトの途中の印,
  expected: 本人確認の途中の印,
});
