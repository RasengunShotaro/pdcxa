import { Fingerprint, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SigninFailure } from "../signin-messages";
import { LoginFeedback } from "./login-feedback";
import { LOGIN_SUBMIT_CLASS } from "./login-scene/login-field";

interface PasskeySignInProps {
  failure: SigninFailure | null;
  isPending: boolean;
  isDisabled: boolean;
  onSignIn: () => void;
}

export function PasskeySignIn({
  failure,
  isPending,
  isDisabled,
  onSignIn,
}: PasskeySignInProps) {
  return (
    <div aria-busy={isPending} className="grid gap-4">
      <Button
        className={LOGIN_SUBMIT_CLASS}
        disabled={isPending || isDisabled}
        onClick={onSignIn}
        type="button"
      >
        {isPending ? (
          <Loader2 aria-hidden="true" className="animate-spin" />
        ) : (
          <Fingerprint aria-hidden="true" />
        )}
        {isPending ? "確認しています" : "パスキーでログイン"}
      </Button>
      <LoginFeedback failure={failure} />
    </div>
  );
}
