"use client";

import { RotateCw } from "lucide-react";
import { useLayoutEffect } from "react";
import { ActionFeedback } from "@/components/elements/action-feedback";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { PasskeySection } from "@/feature/passkey/components/passkey-section";
import { usePasskeys } from "@/feature/passkey/hooks/use-passkeys";
import { ReverificationDialog } from "@/feature/reverification/components/reverification-dialog";
import { useReverification } from "@/feature/reverification/hooks/use-reverification";
import { useSignOutUnverifiedUser } from "@/feature/reverification/hooks/use-sign-out-unverified-user";
import { useSignedInUserId } from "@/feature/reverification/hooks/use-signed-in-user-id";
import type { CurrentUserState } from "@/lib/auth/current-user-state";
import { 画面の中で伝えている自分の情報の失敗 } from "@/lib/auth/shown-load-failure";
import type { AuthUser } from "@/lib/auth/types";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { usePasskeySupport } from "@/lib/auth/use-passkey-support";
import { useSignInFlow } from "@/lib/auth/use-sign-in-flow";
import { useChangeProfileEmail } from "../hooks/use-change-profile-email";
import { useProfilePasskeys } from "../hooks/use-profile-passkeys";
import { useUpdateProfileHandle } from "../hooks/use-update-profile-handle";
import { useUpdateProfileName } from "../hooks/use-update-profile-name";
import { useUpdateProfilePicture } from "../hooks/use-update-profile-picture";
import { ProfileEmailField } from "./profile-email-field";
import { ProfileHandleField } from "./profile-handle-field";
import { ProfileNameField } from "./profile-name-field";
import { ProfilePictureField } from "./profile-picture-field";

function ProfileSkeleton() {
  return (
    <output
      aria-label="プロフィールを読み込み中"
      className="flex flex-col items-center gap-4"
    >
      <Skeleton className="size-24 rounded-full" />
      <Skeleton className="h-10 w-40" />
      <Separator />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
    </output>
  );
}

export function ProfileView() {
  return (
    <>
      <h1 className="sr-only">プロフィール</h1>
      <ProfileEditor />
    </>
  );
}

function ProfileLoadFailure({ onRetry }: { onRetry: () => void }) {
  useLayoutEffect(() => 画面の中で伝えている自分の情報の失敗.show(), []);

  return (
    <>
      <ActionFeedback
        feedback={{
          kind: "error",
          message:
            "プロフィールを読み込めませんでした。時間をおいて再試行してください。",
        }}
      />
      <div className="flex justify-end">
        <Button onClick={onRetry} type="button" variant="outline">
          <RotateCw aria-hidden="true" />
          再試行
        </Button>
      </div>
    </>
  );
}

interface ProfileEditorContentProps {
  state: CurrentUserState;
  onRetry: () => void;
}

export function ProfileEditorContent({
  state,
  onRetry,
}: ProfileEditorContentProps) {
  return (
    <div className="space-y-4">
      {state.status === "ready" ? <ProfileSections user={state.user} /> : null}
      {state.status === "loading" ? <ProfileSkeleton /> : null}
      {state.status === "failed" ? (
        <ProfileLoadFailure onRetry={onRetry} />
      ) : null}
    </div>
  );
}

export function ProfileEditor() {
  const { state, retry } = useCurrentUserState();

  return <ProfileEditorContent onRetry={retry} state={state} />;
}

interface ProfileSectionsProps {
  user: AuthUser;
}

function ProfileSections({ user }: ProfileSectionsProps) {
  const { updateProfileName } = useUpdateProfileName();
  const { updateProfilePicture } = useUpdateProfilePicture();
  const { updateProfileHandle } = useUpdateProfileHandle();
  const { fetchSignedInUserId } = useSignedInUserId();
  const { start: signOutUnverifiedUser } = useSignOutUnverifiedUser();
  const isPasskeySupported = usePasskeySupport();
  const { run, dialog } = useReverification({
    currentUserId: user.id,
    flow: useSignInFlow(),
    fetchSignedInUserId,
    signOutUnverifiedUser,
  });
  const passkeys = usePasskeys(user.id);
  const passkeySection = useProfilePasskeys({ passkeys, run });
  const { startChange, confirmChange } = useChangeProfileEmail({
    currentEmail: user.email,
    run,
  });
  const hasNoPasskey =
    passkeys.list.status === "ready" && passkeys.list.passkeys.length === 0;

  return (
    <>
      <section aria-labelledby="profile-picture-heading" className="space-y-4">
        <h2
          className="text-base font-medium text-muted-foreground"
          id="profile-picture-heading"
        >
          プロフィール画像
        </h2>
        <ProfilePictureField
          displayName={user.displayName ?? "ユーザー"}
          imageUrl={user.imageUrl}
          onUpload={updateProfilePicture}
        />
      </section>
      <Separator />
      <section aria-labelledby="profile-name-heading" className="space-y-4">
        <h2
          className="text-base font-medium text-muted-foreground"
          id="profile-name-heading"
        >
          表示名
        </h2>
        <ProfileNameField
          defaultValues={{ displayName: user.displayName ?? "" }}
          onSubmit={({ displayName }) => updateProfileName(displayName)}
        />
      </section>
      <Separator />
      <section aria-labelledby="profile-handle-heading" className="space-y-4">
        <h2
          className="text-base font-medium text-muted-foreground"
          id="profile-handle-heading"
        >
          ID
        </h2>
        <ProfileHandleField
          defaultValues={{ handle: user.userName ?? "" }}
          onSubmit={updateProfileHandle}
        />
      </section>
      <Separator />
      <section aria-labelledby="profile-passkey-heading" className="space-y-4">
        <h2
          className="text-base font-medium text-muted-foreground"
          id="profile-passkey-heading"
        >
          パスキー
        </h2>
        <PasskeySection {...passkeySection} isSupported={isPasskeySupported} />
      </section>
      <Separator />
      <section aria-labelledby="profile-email-heading" className="space-y-4">
        <h2
          className="text-base font-medium text-muted-foreground"
          id="profile-email-heading"
        >
          メールアドレス
        </h2>
        <ProfileEmailField
          confirmChange={confirmChange}
          currentEmail={user.email}
          startChange={startChange}
        />
      </section>
      <ReverificationDialog
        {...dialog}
        email={user.email}
        isPasskeyAvailable={isPasskeySupported && !hasNoPasskey}
      />
    </>
  );
}
