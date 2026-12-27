"use client";

import { ArrowLeft } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { SUPPORT_ACCEPTED_MESSAGE } from "../signin-messages";
import { LOGIN_SECONDARY_CLASS } from "./login-scene/login-field";

interface SupportAcceptedProps {
  onBack: () => void;
}

export function SupportAccepted({ onBack }: SupportAcceptedProps) {
  const messageRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    messageRef.current?.focus();
  }, []);

  return (
    <div className="grid gap-4">
      <p
        className="px-1 text-sm outline-none"
        ref={messageRef}
        role="status"
        tabIndex={-1}
      >
        {SUPPORT_ACCEPTED_MESSAGE}
      </p>
      <Button
        className={LOGIN_SECONDARY_CLASS}
        onClick={onBack}
        type="button"
        variant="outline"
      >
        <ArrowLeft aria-hidden="true" />
        ログインに戻る
      </Button>
    </div>
  );
}
