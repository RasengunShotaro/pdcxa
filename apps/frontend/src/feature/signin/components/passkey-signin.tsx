import { Fingerprint } from "lucide-react";
import { FailureAlert } from "@/components/elements/action-feedback";
import { BusyButton } from "@/components/elements/busy-button";
import type { SigninFailure } from "../signin-messages";
import {
  LOGIN_ALERT_CLASS,
  LOGIN_SUBMIT_CLASS,
} from "./login-scene/login-field";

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
      <BusyButton
        busyLabel="確認しています"
        className={LOGIN_SUBMIT_CLASS}
        disabled={isDisabled}
        icon={Fingerprint}
        isBusy={isPending}
        label="パスキーでログイン"
        onClick={onSignIn}
        type="button"
      />
      <FailureAlert className={LOGIN_ALERT_CLASS} failure={failure} />
    </div>
  );
}
