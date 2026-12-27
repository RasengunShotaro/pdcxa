interface PromptCondition {
  readonly 対応: boolean;
  readonly 印がある: boolean;
  readonly 後でを選んだ日時: Date | null;
  readonly now: Date;
}

const POSTPONE_MS = 30 * 24 * 60 * 60 * 1000;

export const 案内を出すか = ({
  対応,
  印がある,
  後でを選んだ日時,
  now,
}: PromptCondition): boolean => {
  if (!対応 || 印がある) {
    return false;
  }
  return (
    後でを選んだ日時 === null ||
    now.getTime() - 後でを選んだ日時.getTime() >= POSTPONE_MS
  );
};
