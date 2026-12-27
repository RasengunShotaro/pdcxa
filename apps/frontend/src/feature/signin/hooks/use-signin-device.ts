"use client";

import { useSyncExternalStore } from "react";
import { パスキーの印 } from "@/lib/auth/passkey-mark";

const 変化を購読しない = () => () => {};

const パスキーに対応している = (): boolean =>
  typeof window.PublicKeyCredential !== "undefined";

const 判定できるまでの見立て = (): boolean => true;

interface SigninDevice {
  readonly パスキー対応: boolean;
  readonly 使ったことがある: boolean;
}

export const useSigninDevice = (): SigninDevice => ({
  パスキー対応: useSyncExternalStore(
    変化を購読しない,
    パスキーに対応している,
    判定できるまでの見立て,
  ),
  使ったことがある: useSyncExternalStore(
    変化を購読しない,
    パスキーの印.ある,
    判定できるまでの見立て,
  ),
});
