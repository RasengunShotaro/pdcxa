import { type AuthApi, authClient } from "./auth-client";

export type FetchSignedInUserId = () => Promise<string | null>;

const TIMEOUT_MS = 10_000;

export const createFetchSignedInUserId =
  (client: AuthApi): FetchSignedInUserId =>
  async () => {
    const { data, error } = await client.getSession({
      query: { disableCookieCache: true },
      fetchOptions: { signal: AbortSignal.timeout(TIMEOUT_MS) },
    });
    if (error) {
      throw new Error("ログインしている人を確かめられない");
    }
    return data?.user.id ?? null;
  };

export const fetchSignedInUserId: FetchSignedInUserId =
  createFetchSignedInUserId(authClient);
