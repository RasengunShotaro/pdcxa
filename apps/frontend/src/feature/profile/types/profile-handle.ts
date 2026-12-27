import * as v from "valibot";

export const USER_NAME_PATTERN = /^[A-Za-z0-9_-]{4,64}$/;

export const createHandleFormSchema = (currentHandle: string) =>
  v.object({
    handle: v.pipe(
      v.string(),
      v.trim(),
      v.minLength(1, "IDを入力してください"),
      v.check(
        (handle) => handle === currentHandle || USER_NAME_PATTERN.test(handle),
        "IDは半角英数字と「-」「_」を使い、4〜64文字で入力してください",
      ),
    ),
  });

export type HandleFormSchema = v.InferOutput<
  ReturnType<typeof createHandleFormSchema>
>;
