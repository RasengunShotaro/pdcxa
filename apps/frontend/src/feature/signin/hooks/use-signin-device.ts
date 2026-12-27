"use client";

import { useSyncExternalStore } from "react";
import { パスキーの印 } from "@/lib/auth/passkey-mark";
import { usePasskeySupport } from "@/lib/auth/use-passkey-support";

const 変化を購読しない = () => () => {};

const 判定できるまでの見立て = (): boolean => true;

interface SigninDevice {
  readonly パスキー対応: boolean;
  readonly 使ったことがある: boolean;
}

export const useSigninDevice = (): SigninDevice => ({
  パスキー対応: usePasskeySupport(),
  使ったことがある: useSyncExternalStore(
    変化を購読しない,
    パスキーの印.ある,
    判定できるまでの見立て,
  ),
});
