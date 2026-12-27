import { 編集後の位置を求める } from "./edited-position";
import type { 入力中のメンション } from "./mention-input";

export interface 候補の状態 {
  activeIndex: number;
  dismissedStarts: number[];
  noMatchQuery: string | null;
}

export type 候補の操作 =
  | { type: "move"; direction: 1 | -1; count: number }
  | { type: "queryChanged" }
  | { type: "dismissed"; start: number }
  | { type: "textEdited"; before: string; after: string }
  | { type: "noMatch"; query: string }
  | { type: "mentionEnded" };

export const 候補の初期状態: 候補の状態 = {
  activeIndex: 0,
  dismissedStarts: [],
  noMatchQuery: null,
};

export const 候補の状態を進める = (
  state: 候補の状態,
  action: 候補の操作,
): 候補の状態 => {
  switch (action.type) {
    case "move":
      return action.count === 0
        ? state
        : {
            ...state,
            activeIndex:
              (state.activeIndex + action.direction + action.count) %
              action.count,
          };
    case "queryChanged":
      return { ...state, activeIndex: 0 };
    case "dismissed":
      return {
        ...state,
        dismissedStarts: [...state.dismissedStarts, action.start],
      };
    case "textEdited":
      return {
        ...state,
        dismissedStarts: state.dismissedStarts.flatMap(
          (position) =>
            編集後の位置を求める({
              before: action.before,
              after: action.after,
              position,
            }) ?? [],
        ),
      };
    case "noMatch":
      return { ...state, noMatchQuery: action.query };
    case "mentionEnded":
      return { ...候補の初期状態, dismissedStarts: state.dismissedStarts };
  }
};

export const 候補を開くか = ({
  mention,
  state,
}: {
  mention: 入力中のメンション | null;
  state: 候補の状態;
}): boolean => {
  if (!mention || state.dismissedStarts.includes(mention.start)) {
    return false;
  }
  const 一致なしの続きか =
    state.noMatchQuery !== null &&
    mention.query !== state.noMatchQuery &&
    mention.query.startsWith(state.noMatchQuery);

  return !一致なしの続きか;
};
