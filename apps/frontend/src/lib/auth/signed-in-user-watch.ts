export interface FetchedUser {
  readonly id: string;
  readonly show: () => void;
}

export type FetchUser = () => Promise<FetchedUser | null>;

interface SignedInUserWatchPorts {
  readonly fetchUser: FetchUser;
  readonly reloadPage: () => void;
  readonly intervalMs: number;
}

export interface SignedInUserWatch {
  readonly see: (userId: string | null) => boolean;
  readonly leave: () => void;
  readonly check: () => Promise<void>;
  readonly stop: () => void;
}

export const createSignedInUserWatch = ({
  fetchUser,
  reloadPage,
  intervalMs,
}: SignedInUserWatchPorts): SignedInUserWatch => {
  let shownUserId: string | null = null;
  let hasLeft = true;
  let lastCheckedAt = Date.now();
  let stopCount = 0;
  let waiting: ReturnType<typeof setTimeout> | undefined;

  const cancelWaiting = (): void => {
    clearTimeout(waiting);
    waiting = undefined;
  };

  const see = (userId: string | null): boolean => {
    if (userId === null) {
      return false;
    }
    shownUserId ??= userId;
    if (shownUserId === userId) {
      return true;
    }
    reloadPage();
    return false;
  };

  const check = async (): Promise<void> => {
    if (!hasLeft || waiting !== undefined) {
      return;
    }
    const remainingMs = lastCheckedAt + intervalMs - Date.now();
    if (remainingMs > 0) {
      waiting = setTimeout(() => {
        waiting = undefined;
        void check();
      }, remainingMs);
      return;
    }
    hasLeft = false;
    lastCheckedAt = Date.now();
    const startedAt = stopCount;
    const user = await fetchUser().catch(() => null);
    if (user && stopCount === startedAt && see(user.id)) {
      user.show();
    }
  };

  return {
    see,
    leave: () => {
      hasLeft = true;
      cancelWaiting();
    },
    check,
    stop: () => {
      stopCount += 1;
      cancelWaiting();
    },
  };
};
