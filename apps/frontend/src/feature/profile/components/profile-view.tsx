"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { PasskeySection } from "@/feature/passkey/components/passkey-section";
import { usePasskeys } from "@/feature/passkey/hooks/use-passkeys";
import { ReverificationDialog } from "@/feature/reverification/components/reverification-dialog";
import { usePasskeySupport } from "@/feature/reverification/hooks/use-passkey-support";
import { useReverification } from "@/feature/reverification/hooks/use-reverification";
import { useSignedInUserId } from "@/feature/reverification/hooks/use-signed-in-user-id";
import type { AuthUser } from "@/lib/auth/types";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { useSignInFlow } from "@/lib/auth/use-sign-in-flow";
import { useChangeProfileEmail } from "../hooks/use-change-profile-email";
import { useProfilePasskeys } from "../hooks/use-profile-passkeys";
import { useSignOutUnverifiedUser } from "../hooks/use-sign-out-unverified-user";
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
      <div className="grid w-full gap-4 sm:grid-cols-2">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
    </output>
  );
}

export function ProfileView() {
  return (
    <Card>
      <CardContent className="space-y-4">
        <h1 className="sr-only">プロフィール</h1>
        <ProfileEditor />
      </CardContent>
    </Card>
  );
}

export function ProfileEditor() {
  const { user } = useCurrentUser();

  return (
    <div className="space-y-4">
      {user ? <ProfileSections user={user} /> : <ProfileSkeleton />}
    </div>
  );
}

interface ProfileSectionsProps {
  user: AuthUser;
}

function ProfileSections({ user }: ProfileSectionsProps) {
  const { updateProfileName } = useUpdateProfileName();
  const { updateProfilePicture } = useUpdateProfilePicture();
  const { updateProfileHandle } = useUpdateProfileHandle();
  const { fetchSignedInUserId } = useSignedInUserId();
  const signOutUnverifiedUser = useSignOutUnverifiedUser();
  const signInFlow = useSignInFlow();
  const isPasskeySupported = usePasskeySupport();
  const { run, dialog } = useReverification({
    currentUserId: user.id,
    fetchSignedInUserId,
    signOutUnverifiedUser,
  });
  const passkeys = usePasskeys();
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
          displayName={user.fullName ?? "ユーザー"}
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
          defaultValues={{
            firstName: user.firstName ?? "",
            lastName: user.lastName ?? "",
          }}
          onSubmit={updateProfileName}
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
        flow={signInFlow}
        isPasskeyAvailable={isPasskeySupported && !hasNoPasskey}
      />
    </>
  );
}
