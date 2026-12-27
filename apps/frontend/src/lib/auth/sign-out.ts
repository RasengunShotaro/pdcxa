import type { AuthApi } from "./auth-client";

interface CreateEndSessionInput {
  readonly client: AuthApi;
  readonly timeoutMs: number;
}

interface SignOutPorts {
  readonly endSession: () => Promise<void>;
  readonly goToSignIn: () => void;
  readonly hasArrived: () => boolean;
}

const ARRIVAL_CHECK_INTERVAL_MS = 50;
const ARRIVAL_CHECK_LIMIT = 200;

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

const waitForArrival = (hasArrived: () => boolean): Promise<void> =>
  new Promise((resolve, reject) => {
    const check = (remaining: number): void => {
      if (hasArrived()) {
        resolve();
        return;
      }
      if (remaining === 0) {
        reject(new Error("ログイン画面へ移れない"));
        return;
      }
      setTimeout(() => check(remaining - 1), ARRIVAL_CHECK_INTERVAL_MS);
    };
    check(ARRIVAL_CHECK_LIMIT);
  });

export const signOutAndLeave = async ({
  endSession,
  goToSignIn,
  hasArrived,
}: SignOutPorts): Promise<void> => {
  await endSession();
  goToSignIn();
  await waitForArrival(hasArrived);
};
