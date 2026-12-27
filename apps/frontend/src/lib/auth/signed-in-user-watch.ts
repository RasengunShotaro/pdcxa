export interface FetchedUser {
  readonly id: string;
  readonly show: () => void;
}

export type FetchUser = () => Promise<FetchedUser | null>;

interface SignedInUserWatchPorts {
  readonly fetchUser: FetchUser;
  readonly isPaused: () => boolean;
  readonly onDifferentPerson: (userId: string) => void;
  readonly onIdentifiedLate: () => void;
  readonly onSamePerson: (userId: string) => void;
  readonly intervalMs: number;
}

export interface SignedInUserWatch {
  readonly see: (userId: string) => void;
  readonly miss: () => void;
  readonly leave: () => void;
  readonly hide: () => void;
  readonly check: () => Promise<void>;
  readonly stop: () => void;
}

export const createSignedInUserWatch = ({
  fetchUser,
  isPaused,
  onDifferentPerson,
  onIdentifiedLate,
  onSamePerson,
  intervalMs,
}: SignedInUserWatchPorts): SignedInUserWatch => {
  let shownUserId: string | null = null;
  let hasMissed = false;
  let hasLeft = true;
  let wasHidden = false;
  let isChecking = false;
  let isAskedAgain = false;
  let lastCheckedAt = Date.now();
  let stopCount = 0;
  let waiting: ReturnType<typeof setTimeout> | undefined;

  const cancelWaiting = (): void => {
    clearTimeout(waiting);
    waiting = undefined;
  };

  const hide = (): void => {
    hasLeft = true;
    wasHidden = true;
    cancelWaiting();
  };

  const isSamePerson = (userId: string): boolean => {
    if (shownUserId === null) {
      shownUserId = userId;
      if (hasMissed) {
        onIdentifiedLate();
      }
      return true;
    }
    if (shownUserId === userId) {
      return true;
    }
    if (isPaused()) {
      hide();
    } else {
      onDifferentPerson(userId);
    }
    return false;
  };

  const fetchAndCompare = async (): Promise<void> => {
    const startedAt = stopCount;
    const user = await fetchUser().catch(() => null);
    if (stopCount !== startedAt) {
      return;
    }
    if (isPaused()) {
      hide();
      return;
    }
    if (!user) {
      return;
    }
    hasMissed ||= shownUserId === null;
    if (isSamePerson(user.id)) {
      user.show();
      onSamePerson(user.id);
    }
  };

  const check = async (): Promise<void> => {
    if (!hasLeft || isPaused() || waiting !== undefined) {
      return;
    }
    if (isChecking) {
      isAskedAgain = true;
      return;
    }
    const remainingMs = wasHidden ? 0 : lastCheckedAt + intervalMs - Date.now();
    if (remainingMs > 0) {
      waiting = setTimeout(() => {
        waiting = undefined;
        void check();
      }, remainingMs);
      return;
    }
    hasLeft = false;
    wasHidden = false;
    lastCheckedAt = Date.now();
    isChecking = true;
    await fetchAndCompare();
    isChecking = false;
    if (isAskedAgain) {
      isAskedAgain = false;
      await check();
    }
  };

  return {
    see: (userId) => {
      isSamePerson(userId);
    },
    miss: () => {
      hasMissed = true;
    },
    leave: () => {
      hasLeft = true;
      cancelWaiting();
    },
    hide,
    check,
    stop: () => {
      stopCount += 1;
      isAskedAgain = false;
      cancelWaiting();
    },
  };
};
