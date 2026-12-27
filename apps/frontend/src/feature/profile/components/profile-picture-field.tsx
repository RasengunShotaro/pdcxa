"use client";

import { ImageUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import * as v from "valibot";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { avatarInitials } from "@/feature/pd/components/timeline/avatar-initials";
import {
  ActionFeedback,
  type ActionFeedbackState,
} from "@/feature/reverification/components/action-feedback";
import { BusyButton } from "@/feature/reverification/components/busy-button";
import { アイコン用に整える } from "../resize-avatar";
import { imageFormSchema } from "../types/profile-picture";

interface ProfilePictureFieldProps {
  imageUrl: string | null;
  displayName: string;
  onUpload: (image: Blob) => Promise<void>;
}

const CHANGED_MESSAGE = "画像を変更しました";
const UNREADABLE_MESSAGE =
  "この画像は読み込めませんでした。別の画像を選んでください。";
const UPLOAD_FAILED_MESSAGE =
  "画像のアップロードに失敗しました。時間をおいて再試行してください。";

export function ProfilePictureField({
  imageUrl,
  displayName,
  onUpload,
}: ProfilePictureFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<ActionFeedbackState>({
    kind: "none",
  });
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!previewUrl) {
      return;
    }
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const onSelectFile = async (file: File) => {
    const parsed = v.safeParse(imageFormSchema, { image: file });
    if (!parsed.success) {
      setFeedback({ kind: "error", message: parsed.issues[0].message });
      return;
    }

    setFeedback({ kind: "none" });
    setIsUploading(true);
    try {
      const avatar = await アイコン用に整える(file).catch(() => null);
      if (!avatar) {
        setFeedback({ kind: "error", message: UNREADABLE_MESSAGE });
        toast.error("画像を読み込めませんでした");
        return;
      }
      await onUpload(avatar);
      setPreviewUrl(URL.createObjectURL(avatar));
      setFeedback({ kind: "success", message: CHANGED_MESSAGE });
      toast.success(CHANGED_MESSAGE);
    } catch {
      setFeedback({ kind: "error", message: UPLOAD_FAILED_MESSAGE });
      toast.error("画像のアップロードに失敗しました");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <Avatar className="size-24">
        <AvatarImage
          alt={displayName}
          src={previewUrl ?? imageUrl ?? undefined}
        />
        <AvatarFallback className="text-2xl">
          {avatarInitials(displayName)}
        </AvatarFallback>
      </Avatar>

      <input
        accept="image/*"
        aria-label="プロフィール画像ファイルを選択"
        className="hidden"
        disabled={isUploading}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) {
            void onSelectFile(file);
          }
        }}
        ref={inputRef}
        type="file"
      />
      <BusyButton
        busyLabel="アップロード中"
        icon={ImageUp}
        isBusy={isUploading}
        label="画像を変更する"
        onClick={() => inputRef.current?.click()}
        type="button"
        variant="outline"
      />

      <ActionFeedback feedback={feedback} />
    </div>
  );
}
