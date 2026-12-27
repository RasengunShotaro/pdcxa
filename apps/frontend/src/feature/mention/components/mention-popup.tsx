"use client";

import { CornerDownLeft, RotateCw } from "lucide-react";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { avatarInitials } from "@/feature/pd/components/timeline/avatar-initials";
import { 著者の名前を決める } from "@/feature/pd/utils/author-display";
import { cn } from "@/lib/utils";
import type { MentionCandidate } from "../types";
import { キャレット位置を測る } from "../utils/caret-position";
import { 変換中のキー操作か } from "../utils/composing-key";
import { 候補の行のID, type 候補の表示 } from "../utils/mention-view";

interface MentionPopupProps {
  textarea: HTMLTextAreaElement;
  start: number;
  side: "top" | "bottom";
  listboxId: string;
  view: 候補の表示;
  activeIndex: number;
  onSelect: (candidate: MentionCandidate) => void;
  onRetry: () => void;
  onDismiss: () => void;
}

export function MentionPopup({
  textarea,
  start,
  side,
  listboxId,
  view,
  activeIndex,
  onSelect,
  onRetry,
  onDismiss,
}: MentionPopupProps) {
  const [anchor] = useState(() => ({
    current: {
      contextElement: textarea,
      getBoundingClientRect: () =>
        キャレット位置を測る({ textarea, index: start }),
    },
  }));

  return (
    <Popover
      onOpenChange={(next) => {
        if (!next) {
          onDismiss();
        }
      }}
      open
    >
      <PopoverAnchor virtualRef={anchor} />
      <PopoverContent
        align="start"
        className="max-w-[calc(100vw-1rem)] rounded-2xl p-2 data-[side=bottom]:slide-in-from-top-0! data-[side=top]:slide-in-from-bottom-0! data-[state=open]:zoom-in-100!"
        collisionPadding={8}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => {
          if (変換中のキー操作か(event)) {
            event.preventDefault();
          }
        }}
        onFocusOutside={(event) => event.preventDefault()}
        onMouseDown={(event) => event.preventDefault()}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onPointerDownOutside={(event) => {
          if (event.target === textarea) {
            event.preventDefault();
          }
        }}
        role="presentation"
        side={side}
        sideOffset={8}
      >
        <MentionPopupBody
          activeIndex={activeIndex}
          listboxId={listboxId}
          onRetry={onRetry}
          onSelect={onSelect}
          view={view}
        />
      </PopoverContent>
    </Popover>
  );
}

type MentionPopupBodyProps = Pick<
  MentionPopupProps,
  "view" | "activeIndex" | "listboxId" | "onSelect" | "onRetry"
>;

function MentionPopupBody({
  view,
  activeIndex,
  listboxId,
  onSelect,
  onRetry,
}: MentionPopupBodyProps) {
  switch (view.kind) {
    case "hint":
      return <MentionPopupMessage>名前か ID を入力</MentionPopupMessage>;
    case "empty":
      return <MentionPopupMessage>一致する人がいません</MentionPopupMessage>;
    case "loading":
      return <MentionPopupSkeleton />;
    case "error":
      return (
        <div className="flex flex-col items-start gap-2 px-2 py-1.5">
          <p className="text-sm text-ink-2">候補を読み込めませんでした</p>
          <Button
            className="shrink-0"
            onClick={onRetry}
            size="sm"
            type="button"
            variant="outline"
          >
            <RotateCw aria-hidden="true" className="size-4" />
            再試行
          </Button>
        </div>
      );
    case "candidates":
      return (
        <div aria-label="メンションの候補" id={listboxId} role="listbox">
          {view.candidates.map((candidate, index) => (
            <MentionOption
              candidate={candidate}
              id={候補の行のID({ listboxId, index })}
              isActive={index === activeIndex}
              key={candidate.id}
              onSelect={onSelect}
            />
          ))}
        </div>
      );
  }
}

function MentionPopupMessage({ children }: { children: string }) {
  return <p className="px-2 py-1.5 text-sm text-ink-2">{children}</p>;
}

function MentionPopupSkeleton() {
  return (
    <div aria-busy="true" aria-label="候補を読み込み中" role="status">
      {["first", "second", "third"].map((row) => (
        <div
          className="flex min-h-11 items-center gap-2.5 px-2 py-1.5"
          key={row}
        >
          <Skeleton className="size-8 shrink-0 rounded-full" />
          <span className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3 w-20" />
          </span>
        </div>
      ))}
    </div>
  );
}

interface MentionOptionProps {
  id: string;
  candidate: MentionCandidate;
  isActive: boolean;
  onSelect: (candidate: MentionCandidate) => void;
}

function MentionOption({
  id,
  candidate,
  isActive,
  onSelect,
}: MentionOptionProps) {
  const { name, handle } = 著者の名前を決める(candidate);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: キー操作はフォーカスを持つ入力欄が受ける
    <div
      aria-selected={isActive}
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-fill-hover",
        isActive && "bg-fill-hover",
      )}
      id={id}
      onClick={() => onSelect(candidate)}
      role="option"
      tabIndex={-1}
    >
      <Avatar className="size-8 shrink-0">
        <AvatarImage alt="" src={candidate.imageUrl} />
        <AvatarFallback
          aria-hidden="true"
          className="text-xs font-medium text-ink-2"
        >
          {avatarInitials(candidate.userFullName || candidate.userName)}
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-ink">
          {name}
        </span>
        {handle ? (
          <span className="block truncate text-xs text-ink-3">@{handle}</span>
        ) : null}
      </span>
      {isActive ? (
        <CornerDownLeft
          aria-hidden="true"
          className="size-4 shrink-0 text-ink-3"
        />
      ) : null}
    </div>
  );
}
