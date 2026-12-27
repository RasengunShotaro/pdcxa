"use client";

import { Heart } from "lucide-react";
import { PopOnActivate } from "@/components/elements/pop-on-activate";
import { Button } from "@/components/ui/button";
import type { RePd } from "@/feature/pd/types";
import { いいねボタンの名前を決める } from "@/feature/pd/utils/my-like";
import { useRePdLike } from "@/hooks/use-repd-like";
import { cn } from "@/lib/utils";
import {
  PD_ACTION_ICON_CLASS,
  PD_ACTION_PRESSED_ICON_CLASS,
} from "../timeline/pd-action-style";

interface RePdLikeButtonProps {
  rePd: RePd;
}

export function RePdLikeButton({ rePd }: RePdLikeButtonProps) {
  const { myLike, toggleLike, isPending } = useRePdLike(rePd);

  const isLiked = myLike === "liked";
  const label = rePd.isMyRePd
    ? "自分の返信にはいいねできません"
    : いいねボタンの名前を決める({ likeCount: rePd.likeCount, myLike });

  return (
    <Button
      aria-label={label}
      aria-pressed={myLike === "unknown" ? undefined : isLiked}
      className="h-9 w-auto rounded-[18px] pr-1.5 pl-2.5 hover:bg-transparent dark:hover:bg-transparent"
      disabled={rePd.isMyRePd || isPending || myLike === "unknown"}
      onClick={() => toggleLike()}
      size="icon"
      type="button"
      variant="ghost"
    >
      <PopOnActivate active={isLiked} ripple>
        <Heart
          aria-hidden="true"
          className={cn(
            PD_ACTION_ICON_CLASS,
            "transition-[color,fill] duration-150",
            isLiked ? PD_ACTION_PRESSED_ICON_CLASS : "text-ink-3",
          )}
        />
      </PopOnActivate>
    </Button>
  );
}
