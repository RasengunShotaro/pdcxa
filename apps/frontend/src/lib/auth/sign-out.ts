import type { AuthApi } from "./auth-client";

interface CreateEndSessionInput {
  readonly client: AuthApi;
  readonly timeoutMs: number;
}

interface SignOutPorts {
  readonly endSession: () => Promise<void>;
  readonly clearCache: () => void;
  readonly goToSignIn: () => void;
  readonly hasArrived: () => boolean;
  readonly loadSignIn: () => void;
}

const ARRIVAL_CHECK_INTERVAL_MS = 50;
const ARRIVAL_CHECK_LIMIT = 80;

export const createEndSession =
  ({ client, timeoutMs }: CreateEndSessionInput) =>
  async (): Promise<void> => {
    const { error } = await client.signOut({
      fetchOptions: { signal: AbortSignal.timeout(timeoutMs) },
    });
    if (error) {
      throw new Error(`ログアウトできない: ${error.status}`);
    }
  };

const waitForArrival = (hasArrived: () => boolean): Promise<boolean> =>
  new Promise((resolve) => {
    const check = (remaining: number): void => {
      if (hasArrived() || remaining === 0) {
        resolve(hasArrived());
        return;
      }
      setTimeout(() => check(remaining - 1), ARRIVAL_CHECK_INTERVAL_MS);
    };
    check(ARRIVAL_CHECK_LIMIT);
  });

export const signOutAndLeave = async ({
  endSession,
  clearCache,
  goToSignIn,
  hasArrived,
  loadSignIn,
}: SignOutPorts): Promise<void> => {
  await endSession();
  clearCache();
  goToSignIn();
  if (!(await waitForArrival(hasArrived))) {
    loadSignIn();
  }
};
