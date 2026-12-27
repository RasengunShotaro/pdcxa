import {
  USER_NAME_CHARACTERS,
  USER_NAME_MAX_LENGTH,
  USER_NAME_MIN_LENGTH,
} from "@/feature/profile/types/profile-handle";

export type RuleStatus = "waiting" | "met" | "broken";

export interface UserNameRuleStatuses {
  readonly characters: RuleStatus;
  readonly length: RuleStatus;
}

const charactersStatus = (userName: string): RuleStatus => {
  if (userName === "") {
    return "waiting";
  }
  return USER_NAME_CHARACTERS.test(userName) ? "met" : "broken";
};

const lengthStatus = (userName: string): RuleStatus => {
  if (userName.length < USER_NAME_MIN_LENGTH) {
    return "waiting";
  }
  return userName.length <= USER_NAME_MAX_LENGTH ? "met" : "broken";
};

export const IDの規則に合うか確かめる = (
  userName: string,
): UserNameRuleStatuses => ({
  characters: charactersStatus(userName),
  length: lengthStatus(userName),
});
