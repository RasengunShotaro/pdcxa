"use client";

import { type ComponentProps, useId } from "react";
import { Textarea } from "@/components/ui/textarea";
import { useMentionAutocomplete } from "../hooks/use-mention-autocomplete";
import type { MentionCandidate } from "../types";
import { 候補の行のID, type 候補の表示 } from "../utils/mention-view";
import { MentionPopup } from "./mention-popup";

interface MentionTextareaProps
  extends Omit<ComponentProps<"textarea">, "value" | "onChange"> {
  value: string;
  onValueChange: (value: string) => void;
  suggestedUsers: MentionCandidate[];
  appearance: "field" | "bare";
  side: "top" | "bottom";
}

const 読み上げる文言 = (view: 候補の表示): string => {
  switch (view.kind) {
    case "candidates":
      return `候補 ${view.candidates.length} 人`;
    case "empty":
      return "一致する人がいません";
    case "error":
      return "候補を読み込めませんでした";
    case "hint":
      return "名前か ID を入力";
    case "loading":
      return "";
  }
};

export function MentionTextarea({
  value,
  onValueChange,
  suggestedUsers,
  appearance,
  side,
  onBlur,
  onKeyDown,
  onSelect,
  ...props
}: MentionTextareaProps) {
  const listboxId = useId();
  const {
    open,
    changeText,
    moveCaret,
    leave,
    dismiss,
    select,
    handleKeyDown,
    retry,
  } = useMentionAutocomplete({ value, onValueChange, suggestedUsers });
  const hasList = open?.view.kind === "candidates";

  const textareaProps: ComponentProps<"textarea"> = {
    ...props,
    "aria-activedescendant": hasList
      ? 候補の行のID({ listboxId, index: open.activeIndex })
      : undefined,
    "aria-autocomplete": "list",
    "aria-controls": hasList ? listboxId : undefined,
    onBlur: (event) => {
      onBlur?.(event);
      leave();
    },
    onChange: (event) => changeText(event.currentTarget),
    onKeyDown: (event) => {
      onKeyDown?.(event);
      if (!event.defaultPrevented) {
        handleKeyDown(event);
      }
    },
    onSelect: (event) => {
      onSelect?.(event);
      moveCaret(event.currentTarget);
    },
    value,
  };

  return (
    <>
      {appearance === "field" ? (
        <Textarea {...textareaProps} />
      ) : (
        <textarea {...textareaProps} />
      )}
      <span aria-live="polite" className="sr-only">
        {open ? 読み上げる文言(open.view) : ""}
      </span>
      {open ? (
        <MentionPopup
          activeIndex={open.activeIndex}
          key={open.start}
          listboxId={listboxId}
          onDismiss={dismiss}
          onRetry={retry}
          onSelect={select}
          side={side}
          start={open.start}
          textarea={open.textarea}
          view={open.view}
        />
      ) : null}
    </>
  );
}
