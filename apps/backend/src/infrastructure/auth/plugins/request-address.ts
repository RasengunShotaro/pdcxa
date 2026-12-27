import { BASE_ERROR_CODES } from "better-auth";
import { APIError } from "better-auth/api";
import { z } from "zod";
import { メールアドレスをそろえる } from "#/domain/mail/address";

const アドレスの形 = z
  .string()
  .transform(メールアドレスをそろえる)
  .pipe(z.email());

export const 入力のアドレスを読む = ({
  body,
  field,
}: {
  body: unknown;
  field: "email" | "newEmail";
}): string => {
  const value: unknown =
    typeof body === "object" && body !== null
      ? Reflect.get(body, field)
      : undefined;
  const parsed = アドレスの形.safeParse(value);
  if (!parsed.success) {
    throw APIError.from("BAD_REQUEST", BASE_ERROR_CODES.INVALID_EMAIL);
  }
  return parsed.data;
};
