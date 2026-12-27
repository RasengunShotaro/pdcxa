import type { MentionCandidate } from "../types";

export type 候補の表示 =
  | { kind: "hint" }
  | { kind: "candidates"; candidates: MentionCandidate[] }
  | { kind: "loading" }
  | { kind: "empty" }
  | { kind: "error" };

interface 候補の表示を決めるInput {
  query: string;
  suggestions: MentionCandidate[];
  results: MentionCandidate[] | null;
  isSettled: boolean;
  isError: boolean;
  isSlow: boolean;
}

const 手元の人を出す = (suggestions: MentionCandidate[]): 候補の表示 =>
  suggestions.length > 0
    ? { kind: "candidates", candidates: suggestions }
    : { kind: "hint" };

export const 候補の表示を決める = ({
  query,
  suggestions,
  results,
  isSettled,
  isError,
  isSlow,
}: 候補の表示を決めるInput): 候補の表示 => {
  if (query === "") {
    return 手元の人を出す(suggestions);
  }
  if (results && results.length > 0) {
    return { kind: "candidates", candidates: results };
  }
  if (!isSettled && isSlow) {
    return { kind: "loading" };
  }
  if (isError) {
    return { kind: "error" };
  }
  return results ? { kind: "empty" } : 手元の人を出す(suggestions);
};

export const 候補の行のID = ({
  listboxId,
  index,
}: {
  listboxId: string;
  index: number;
}): string => `${listboxId}-${index}`;
