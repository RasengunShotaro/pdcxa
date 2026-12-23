"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useChangeEmail } from "@/lib/auth/use-change-email";
import { useCurrentUser } from "@/lib/auth/use-current-user";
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
  const { updateProfileName } = useUpdateProfileName();
  const { updateProfilePicture } = useUpdateProfilePicture();
  const { updateProfileHandle } = useUpdateProfileHandle();
  const { startChange, confirmChange } = useChangeEmail();

  return (
    <div className="space-y-4">
      {user ? (
        <>
          <section
            aria-labelledby="profile-picture-heading"
            className="space-y-4"
          >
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
          <section
            aria-labelledby="profile-handle-heading"
            className="space-y-4"
          >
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
          <section
            aria-labelledby="profile-email-heading"
            className="space-y-4"
          >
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
        </>
      ) : (
        <ProfileSkeleton />
      )}
    </div>
  );
}
