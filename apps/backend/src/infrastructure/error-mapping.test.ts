import { DrizzleQueryError } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { toClerkError, toDatabaseError, toStorageError } from "./error-mapping";

describe("toDatabaseError", () => {
  it("DBエラーからエラーコードと制約名を取り出す", () => {
    const pgError = Object.assign(new Error("duplicate key value"), {
      code: "23505",
      constraint: "pd_likes_pkey",
    });

    const result = toDatabaseError(pgError);

    expect(result.code).toBe("23505");
    expect(result.constraint).toBe("pd_likes_pkey");
  });

  it.each([
    ["本番", "constraint"],
    ["テスト", "constraint_name"],
  ])(
    "%sの DB の失敗が包まれていても、元のエラーコードと制約名を取り出す",
    (_, key) => {
      const result = toDatabaseError(
        new DrizzleQueryError(
          "update users",
          [],
          Object.assign(new Error("duplicate key value"), {
            code: "23505",
            [key]: "users_email_unique",
          }),
        ),
      );

      expect(result.code).toBe("23505");
      expect(result.constraint).toBe("users_email_unique");
    },
  );

  it("DB に渡した値を残さず、原因を調べるためのエラーコードを残す", () => {
    const result = toDatabaseError(
      new DrizzleQueryError(
        'update "users" set "name" = $1',
        ["秘密の名前", "taro@example.com"],
        Object.assign(new Error('invalid input syntax: "秘密の名前"'), {
          code: "22P02",
        }),
      ),
    );

    expect(result.message).toBe(
      'Failed query: update "users" set "name" = $1 (code: 22P02)',
    );
  });

  it("失敗の原因が自分自身を指していても、止まる", () => {
    const error = new Error("循環");
    error.cause = error;

    expect(toDatabaseError(error).message).toBe("循環");
  });

  it("構造を持たない値はメッセージだけ文字列化しエラーコードは持たせない", () => {
    const result = toDatabaseError("接続に失敗しました");

    expect(result.message).toBe("接続に失敗しました");
    expect(result.code).toBeUndefined();
    expect(result.constraint).toBeUndefined();
  });
});

describe("toClerkError", () => {
  it("認証サービスのエラー応答からHTTPステータスと先頭エラーのコードと詳細文言を取り出す", () => {
    const clerkError = Object.assign(new Error("Unprocessable Entity"), {
      status: 422,
      errors: [
        {
          code: "form_identifier_exists",
          message: "exists",
          longMessage: "その識別子は既に使われています",
        },
      ],
    });

    const result = toClerkError(clerkError);

    expect(result.status).toBe(422);
    expect(result.code).toBe("form_identifier_exists");
    expect(result.message).toBe("その識別子は既に使われています");
  });

  it("構造化されたエラー詳細が無ければ例外メッセージをそのまま使う", () => {
    const result = toClerkError(new Error("network down"));

    expect(result.message).toBe("network down");
    expect(result.status).toBeUndefined();
    expect(result.code).toBeUndefined();
  });
});

describe("toStorageError", () => {
  it("Error の message を保持する", () => {
    const result = toStorageError(new Error("R2 upload failed"));

    expect(result.message).toBe("R2 upload failed");
  });
});
