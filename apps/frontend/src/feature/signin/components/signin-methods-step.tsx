"use client";

import { Mail } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { EASE_OUT, NORMAL_SECONDS } from "@/components/elements/motion-timing";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type {
  PasskeySignInResult,
  SendCodeResult,
} from "@/lib/auth/sign-in-flow";
import { SIGNIN_FAILURE, type SigninFailure } from "../signin-messages";
import type { ログイン手段 } from "../signin-methods";
import { EmailSignIn } from "./email-signin";
import { PasskeySignIn } from "./passkey-signin";

interface SignInMethodsStepProps {
  methods: ログイン手段;
  defaultEmail: string;
  isLeaving: boolean;
  shouldFocusEmail: boolean;
  onChooseEmail: () => void;
  onPasskey: () => Promise<PasskeySignInResult>;
  onSendCode: (email: string) => Promise<SendCodeResult>;
  onOpenSupport: (email: string) => void;
}

type Working = "none" | "passkey" | "email";

export function SignInMethodsStep({
  methods,
  defaultEmail,
  isLeaving,
  shouldFocusEmail,
  onChooseEmail,
  onPasskey,
  onSendCode,
  onOpenSupport,
}: SignInMethodsStepProps) {
  const [working, setWorking] = useState<Working>("none");
  const [failure, setFailure] = useState<SigninFailure | null>(null);

  const signInWithPasskey = async () => {
    setFailure(null);
    setWorking("passkey");
    const result = await onPasskey();
    setWorking("none");
    if (result.ok) return;
    setFailure(SIGNIN_FAILURE.passkey);
    toast.warning(SIGNIN_FAILURE.passkey.message);
  };

  const sendCode = async (email: string) => {
    setWorking("email");
    const result = await onSendCode(email);
    setWorking("none");
    return result;
  };

  return (
    <>
      {methods.パスキー ? (
        <PasskeySignIn
          failure={failure}
          isDisabled={working === "email"}
          isPending={working === "passkey" || isLeaving}
          onSignIn={signInWithPasskey}
        />
      ) : null}
      {methods.メール ? null : (
        <Button
          className="h-10 justify-self-center px-3 text-sm font-normal text-foreground/80 hover:translate-y-0 hover:text-foreground"
          disabled={working !== "none" || isLeaving}
          onClick={onChooseEmail}
          type="button"
          variant="link"
        >
          <Mail />
          メールでログイン
        </Button>
      )}
      <AnimatePresence initial={false}>
        {methods.メール ? (
          <m.div
            animate={{ opacity: 1 }}
            className="grid gap-4"
            initial={{ opacity: 0 }}
            key="email"
            transition={{ duration: NORMAL_SECONDS, ease: EASE_OUT }}
          >
            {methods.パスキー ? (
              <div className="flex items-center gap-3 text-xs">
                <Separator className="flex-1 bg-foreground/30" />
                または
                <Separator className="flex-1 bg-foreground/30" />
              </div>
            ) : null}
            <EmailSignIn
              defaultEmail={defaultEmail}
              isDisabled={working === "passkey" || isLeaving}
              isMainMethod={!methods.パスキー}
              onOpenSupport={onOpenSupport}
              onSendCode={sendCode}
              shouldFocus={shouldFocusEmail}
            />
          </m.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
