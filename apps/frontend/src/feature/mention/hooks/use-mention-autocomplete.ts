"use client";

import { type KeyboardEvent, useReducer, useState } from "react";
import { flushSync } from "react-dom";
import type { MentionCandidate } from "../types";
import { 変換中のキー操作か } from "../utils/composing-key";
import {
  メンションを差し込む,
  入力中のメンションを見つける,
} from "../utils/mention-input";
import {
  候補の初期状態,
  候補の状態を進める,
  候補を開くか,
} from "../utils/mention-popup-state";
import type { 候補の表示 } from "../utils/mention-view";
import { useMentionSearch } from "./use-mention-search";

interface 入力位置 {
  textarea: HTMLTextAreaElement;
  caret: number;
}

interface UseMentionAutocompleteParams {
  value: string;
  onValueChange: (value: string) => void;
  suggestedUsers: MentionCandidate[];
}

interface 開いている候補 {
  textarea: HTMLTextAreaElement;
  start: number;
  view: 候補の表示;
  activeIndex: number;
}

const 選択中のカーソル位置 = (textarea: HTMLTextAreaElement): number | null =>
  textarea.selectionStart === textarea.selectionEnd
    ? textarea.selectionStart
    : null;

export const useMentionAutocomplete = ({
  value,
  onValueChange,
  suggestedUsers,
}: UseMentionAutocompleteParams) => {
  const [position, setPosition] = useState<入力位置 | null>(null);
  const [state, dispatch] = useReducer(候補の状態を進める, 候補の初期状態);
  const [mentionSession, startMentionSession] = useReducer(
    (session: number) => session + 1,
    0,
  );

  const mention = position
    ? 入力中のメンションを見つける({ text: value, caret: position.caret })
    : null;
  const isOpen = 候補を開くか({ mention, state });
  const query = isOpen && mention ? mention.query : "";
  const { view, isSettled, retry } = useMentionSearch({
    query,
    mentionSession,
    suggestedUsers,
  });
  const candidates = view.kind === "candidates" ? view.candidates : [];
  const activeIndex =
    state.activeIndex < candidates.length ? state.activeIndex : 0;

  const open: 開いている候補 | null =
    isOpen && mention && position
      ? {
          textarea: position.textarea,
          start: mention.start,
          view,
          activeIndex,
        }
      : null;

  const moveTo = ({
    textarea,
    text,
    caret,
  }: {
    textarea: HTMLTextAreaElement;
    text: string;
    caret: number | null;
  }) => {
    const next =
      caret === null ? null : 入力中のメンションを見つける({ text, caret });
    if (text !== value) {
      dispatch({ type: "textEdited", before: value, after: text });
    }
    const isSameStart = next?.start === mention?.start;

    if (!next) {
      dispatch({ type: "mentionEnded" });
    } else if (!isSameStart || next.query !== mention?.query) {
      if (isOpen && isSettled && view.kind === "empty") {
        dispatch({ type: "noMatch", query });
      }
      dispatch({ type: "queryChanged" });
      if (!isSameStart || next.query === "") {
        startMentionSession();
      }
    }
    setPosition(caret === null ? null : { textarea, caret });
  };

  const changeText = (textarea: HTMLTextAreaElement) => {
    onValueChange(textarea.value);
    moveTo({
      textarea,
      text: textarea.value,
      caret: 選択中のカーソル位置(textarea),
    });
  };

  const moveCaret = (textarea: HTMLTextAreaElement) =>
    moveTo({
      textarea,
      text: value,
      caret: 選択中のカーソル位置(textarea),
    });

  const leave = () => {
    dispatch({ type: "mentionEnded" });
    setPosition(null);
  };

  const dismiss = () => {
    if (mention) {
      dispatch({ type: "dismissed", start: mention.start });
    }
  };

  const select = (candidate: MentionCandidate) => {
    if (!mention || !position) {
      return;
    }
    const { textarea, caret } = position;
    const next = メンションを差し込む({
      text: value,
      caret,
      start: mention.start,
      userName: candidate.userName,
    });
    flushSync(() => {
      onValueChange(next.text);
      moveTo({ textarea, text: next.text, caret: next.caret });
    });
    textarea.setSelectionRange(next.caret, next.caret);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const active = open ? candidates[activeIndex] : undefined;
    const hasModifier =
      event.shiftKey || event.ctrlKey || event.metaKey || event.altKey;
    if (!active || hasModifier || 変換中のキー操作か(event.nativeEvent)) {
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      dispatch({
        type: "move",
        direction: event.key === "ArrowDown" ? 1 : -1,
        count: candidates.length,
      });
    }
    if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault();
      select(active);
    }
  };

  return {
    open,
    changeText,
    moveCaret,
    leave,
    dismiss,
    select,
    handleKeyDown,
    retry,
  };
};
