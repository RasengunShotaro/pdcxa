import * as v from "valibot";

export const USER_NAME_MIN_LENGTH = 4;
export const USER_NAME_MAX_LENGTH = 64;
export const USER_NAME_CHARACTERS = /^[A-Za-z0-9_-]+$/;

const isUsableUserName = (userName: string): boolean =>
  USER_NAME_CHARACTERS.test(userName) &&
  userName.length >= USER_NAME_MIN_LENGTH &&
  userName.length <= USER_NAME_MAX_LENGTH;

export const USER_NAME_RULE_MESSAGE = `IDは半角英数字と「-」「_」を使い、${USER_NAME_MIN_LENGTH}〜${USER_NAME_MAX_LENGTH}文字で入力してください`;

export const createHandleFormSchema = (currentHandle: string) =>
  v.object({
    handle: v.pipe(
      v.string(),
      v.trim(),
      v.minLength(1, "IDを入力してください"),
      v.check(
        (handle) => handle === currentHandle || isUsableUserName(handle),
        USER_NAME_RULE_MESSAGE,
      ),
    ),
  });

export type HandleFormSchema = v.InferOutput<
  ReturnType<typeof createHandleFormSchema>
>;
