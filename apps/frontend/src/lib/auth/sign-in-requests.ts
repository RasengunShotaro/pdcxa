import type { AuthApi } from "./auth-client";
import { toCodeSignInFailure, toSendCodeFailure } from "./auth-failure";
import type { SignInFlow } from "./sign-in-flow";

export const createSignInFlow = (client: AuthApi): SignInFlow => ({
  signInWithPasskey: async () => {
    const { error } = await client.signIn.passkey();
    return error ? { ok: false } : { ok: true };
  },
  sendCode: async (email) => {
    const { error } = await client.emailOtp.sendVerificationOtp({
      email,
      type: "sign-in",
    });
    return error
      ? { ok: false, reason: toSendCodeFailure(error) }
      : { ok: true };
  },
  signInWithCode: async ({ email, code }) => {
    const { error } = await client.signIn.emailOtp({ email, otp: code });
    return error
      ? { ok: false, reason: toCodeSignInFailure(error) }
      : { ok: true };
  },
});
