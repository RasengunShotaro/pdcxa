import { DrizzleQueryError } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { 重複した制約の名前 } from "./unique-violation";

const aDriverError = (fields: Record<string, string>) =>
  Object.assign(new Error("duplicate key value"), fields);

describe("重複した制約の名前", () => {
  it.each([
    ["本番", "constraint"],
    ["テスト", "constraint_name"],
  ])("%sの DB が返す重複の失敗から、制約の名前を取り出す", (_, key) => {
    const error = new DrizzleQueryError(
      "update users",
      [],
      aDriverError({ code: "23505", [key]: "users_email_unique" }),
    );

    expect(重複した制約の名前(error)).toBe("users_email_unique");
  });

  it("重複ではない失敗では null を返す", () => {
    const error = aDriverError({ code: "23503", constraint: "users_fk" });

    expect(重複した制約の名前(error)).toBeNull();
  });

  it("失敗の原因が自分自身を指していても、止まる", () => {
    const error = new Error("循環");
    error.cause = error;

    expect(重複した制約の名前(error)).toBeNull();
  });
});
