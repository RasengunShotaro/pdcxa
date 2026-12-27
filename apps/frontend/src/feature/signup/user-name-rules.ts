export type RuleStatus = "waiting" | "met" | "broken";

export interface UserNameRuleStatuses {
  readonly characters: RuleStatus;
  readonly length: RuleStatus;
}

const MIN_LENGTH = 4;
const MAX_LENGTH = 64;
const USABLE_CHARACTERS = /^[A-Za-z0-9_-]+$/;

export const USER_NAME_PATTERN = /^[A-Za-z0-9_-]{4,64}$/;

const charactersStatus = (userName: string): RuleStatus => {
  if (userName === "") {
    return "waiting";
  }
  return USABLE_CHARACTERS.test(userName) ? "met" : "broken";
};

const lengthStatus = (userName: string): RuleStatus => {
  if (userName.length < MIN_LENGTH) {
    return "waiting";
  }
  return userName.length <= MAX_LENGTH ? "met" : "broken";
};

export const IDの規則に合うか確かめる = (
  userName: string,
): UserNameRuleStatuses => ({
  characters: charactersStatus(userName),
  length: lengthStatus(userName),
});
