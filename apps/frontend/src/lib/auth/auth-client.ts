import { passkeyClient } from "@better-auth/passkey/client";
import { createAuthClient } from "better-auth/client";
import { emailOTPClient } from "better-auth/client/plugins";
import {
  type HandleSessionExpired,
  handleSessionExpired,
} from "./session-expired";

type Send = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

interface AuthApiPorts {
  readonly send: Send;
  readonly onSessionExpired: HandleSessionExpired;
}

export const OFFLINE_CODE = "OFFLINE";

const SIGN_IN_ENDPOINTS: readonly string[] = [
  "/passkey/verify-authentication",
  "/sign-in/email-otp",
];

const urlOf = (input: RequestInfo | URL): string =>
  input instanceof Request ? input.url : input.toString();

const isSignIn = (input: RequestInfo | URL): boolean =>
  SIGN_IN_ENDPOINTS.some((endpoint) => urlOf(input).endsWith(endpoint));

export const createAuthApi = ({ send, onSessionExpired }: AuthApiPorts) =>
  createAuthClient({
    basePath: "/api/auth",
    plugins: [emailOTPClient(), passkeyClient()],
    fetchOptions: {
      customFetchImpl: async (input, init) => {
        try {
          const response = await send(input, init);
          await response.clone().arrayBuffer();
          if (response.status === 401 && !isSignIn(input)) {
            onSessionExpired();
          }
          return response;
        } catch {
          return Response.json({ code: OFFLINE_CODE }, { status: 503 });
        }
      },
    },
  });

export type AuthApi = ReturnType<typeof createAuthApi>;

export const authClient: AuthApi = createAuthApi({
  send: (input, init) => fetch(input, init),
  onSessionExpired: handleSessionExpired,
});
