"use client";

import { useEffect, useState } from "react";
import { パスキーの印 } from "@/lib/auth/passkey-mark";
import { isPasskeySupported } from "@/lib/auth/use-passkey-support";
import type { AddPasskeyResult } from "../add-passkey";
import { アプリへ入る演出が終わったら呼ぶ } from "../after-enter-transition";
import { 端末の名前を作る } from "../device-name";
import { useAddPasskey } from "../hooks/use-add-passkey";
import { メールでログインした直後の印 } from "../just-signed-in";
import { 案内を出すか } from "../passkey-prompt";
import { 案内を後にした日時 } from "../prompt-postponed";
import { PasskeyPrompt } from "./passkey-prompt";

const この端末に案内を出すか = (): boolean =>
  案内を出すか({
    対応: isPasskeySupported(),
    印がある: パスキーの印.ある(),
    後でを選んだ日時: 案内を後にした日時.読む(),
    now: new Date(),
  });

export function PasskeyPromptGate() {
  const { addPasskey } = useAddPasskey();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!メールでログインした直後の印.ある()) {
      return;
    }
    if (!この端末に案内を出すか()) {
      メールでログインした直後の印.消す();
      return;
    }
    return アプリへ入る演出が終わったら呼ぶ(() => {
      メールでログインした直後の印.消す();
      setIsOpen(true);
    });
  }, []);

  const handleAdd = async (): Promise<AddPasskeyResult> => {
    const result = await addPasskey(端末の名前を作る(navigator.userAgent));
    if (result.ok) {
      パスキーの印.付ける();
    }
    return result;
  };

  const handlePostpone = () => {
    案内を後にした日時.残す(new Date());
    setIsOpen(false);
  };

  return (
    <PasskeyPrompt
      onAdd={handleAdd}
      onClose={() => setIsOpen(false)}
      onPostpone={handlePostpone}
      open={isOpen}
    />
  );
}
