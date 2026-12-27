import type { SignInFlow } from "@/lib/auth/sign-in-flow";

interface 途中の印を残してログインするInput {
  readonly flow: SignInFlow;
  readonly 印がある: () => boolean;
  readonly 印を残す: () => void;
  readonly 印を消す: () => void;
}

export const 途中の印を残してログインする = ({
  flow,
  印がある,
  印を残す,
  印を消す,
}: 途中の印を残してログインするInput): SignInFlow => ({
  signInWithPasskey: async () => {
    印を残す();
    const result = await flow.signInWithPasskey();
    if (!result.ok) {
      印を残す();
    }
    return result;
  },
  sendCode: flow.sendCode,
  signInWithCode: async (input) => {
    const hadMark = 印がある();
    印を残す();
    const result = await flow.signInWithCode(input);
    if (result.ok) {
      return result;
    }
    if (result.reason !== "incorrectCode") {
      印を残す();
    } else if (!hadMark) {
      印を消す();
    }
    return result;
  },
});
