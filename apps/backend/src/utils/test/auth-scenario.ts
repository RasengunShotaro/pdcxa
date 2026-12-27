import { sql } from "drizzle-orm";
import { vi } from "vitest";
import { passkeys, sessions, users } from "#/db/schema";
import type { Auth } from "#/infrastructure/auth/create-auth";
import type { DbClient } from "#/lib/db";
import { 認証のリクエスト } from "./auth";

const 分 = 60 * 1000;

type 呼んだ結果 = { status: number; body: unknown; response: Response };

type 呼び出し = Omit<Parameters<typeof 認証のリクエスト>[0], "path">;

export const 呼ぶ = async ({
  auth,
  path,
  ...rest
}: 呼び出し & { auth: Auth; path: string }): Promise<呼んだ結果> => {
  const response = await auth.handler(認証のリクエスト({ path, ...rest }));
  const text = await response.text();
  const body: unknown = text.startsWith("{") ? JSON.parse(text) : text;
  return { status: response.status, body, response };
};

export const コードを要求する = ({
  auth,
  email,
  source = "203.0.113.1",
  type = "sign-in",
}: {
  auth: Auth;
  email: string;
  source?: string;
  type?: string;
}): Promise<呼んだ結果> =>
  呼ぶ({
    auth,
    path: "/email-otp/send-verification-otp",
    body: { email, type },
    headers: { "cf-connecting-ip": source },
  });

export const コードでログインする = ({
  auth,
  email,
  otp,
}: {
  auth: Auth;
  email: string;
  otp: string;
}): Promise<呼んだ結果> =>
  呼ぶ({ auth, path: "/sign-in/email-otp", body: { email, otp } });

export const 違うコード = (code: string): string =>
  code === "000000" ? "111111" : "000000";

export const 出力を集める = (): string[] => {
  const 出力: string[] = [];
  for (const level of ["log", "debug", "info", "warn", "error"] as const) {
    vi.spyOn(console, level).mockImplementation((...args) => {
      出力.push(
        args
          .map((arg) =>
            arg instanceof Error
              ? `${arg.message} ${arg.stack} ${String(arg.cause)}`
              : String(arg),
          )
          .join(" "),
      );
    });
  }
  return 出力;
};

export const 認証のテストデータ = (テストDB: () => DbClient) => {
  const 利用者を登録する = (id: string) =>
    テストDB()
      .insert(users)
      .values({
        id,
        email: `${id}@example.com`,
        emailVerified: true,
        name: `${id}の表示名`,
        userName: `${id}_name`,
      });

  const パスキーを登録する = ({ id, userId }: { id: string; userId: string }) =>
    テストDB()
      .insert(passkeys)
      .values({
        id,
        userId,
        name: "元の名前",
        publicKey: "AAAA",
        credentialID: `credential-${id}`,
        counter: 0,
        deviceType: "singleDevice",
        backedUp: false,
      });

  const 利用者のアドレス = async () =>
    (
      await テストDB()
        .select({ email: users.email })
        .from(users)
        .orderBy(users.email)
    ).map(({ email }) => email);

  const セッションの作成をずらす = ({
    now,
    minutes,
  }: {
    now: Date;
    minutes: number;
  }) =>
    テストDB()
      .update(sessions)
      .set({ createdAt: new Date(now.getTime() - minutes * 分) });

  const コードの置き場所が無い間に行う = async <T>(
    処理: () => Promise<T>,
  ): Promise<T> => {
    await テストDB().execute(
      sql`alter table verifications rename to verifications_hidden`,
    );
    try {
      return await 処理();
    } finally {
      await テストDB().execute(
        sql`alter table verifications_hidden rename to verifications`,
      );
    }
  };

  const セッションを消せない間に行う = async <T>(
    処理: () => Promise<T>,
  ): Promise<T> => {
    await テストDB().execute(
      sql`create function refuse_delete() returns trigger language plpgsql as $$ begin raise exception 'refused'; end $$`,
    );
    await テストDB().execute(
      sql`create trigger refuse_delete before delete on sessions for each row execute function refuse_delete()`,
    );
    try {
      return await 処理();
    } finally {
      await テストDB().execute(sql`drop function refuse_delete cascade`);
    }
  };

  const セッションを読めない間に行う = async <T>(
    処理: () => Promise<T>,
  ): Promise<T> => {
    await テストDB().execute(
      sql`alter table sessions rename to sessions_hidden`,
    );
    try {
      return await 処理();
    } finally {
      await テストDB().execute(
        sql`alter table sessions_hidden rename to sessions`,
      );
    }
  };

  const セッションを一度しか読めない間に行う = async <T>(
    処理: () => Promise<T>,
  ): Promise<T> => {
    await テストDB().execute(sql`create sequence session_reads`);
    await テストDB().execute(
      sql`create function refuse_second_read() returns boolean language plpgsql volatile as $$ begin if nextval('session_reads') > 1 then raise exception 'refused'; end if; return true; end $$`,
    );
    await テストDB().execute(
      sql`alter table sessions rename to sessions_hidden`,
    );
    await テストDB().execute(
      sql`create view sessions as select * from sessions_hidden where refuse_second_read()`,
    );
    try {
      return await 処理();
    } finally {
      await テストDB().execute(sql`drop view sessions`);
      await テストDB().execute(
        sql`alter table sessions_hidden rename to sessions`,
      );
      await テストDB().execute(sql`drop function refuse_second_read`);
      await テストDB().execute(sql`drop sequence session_reads`);
    }
  };

  return {
    コードの置き場所が無い間に行う,
    セッションを一度しか読めない間に行う,
    セッションを消せない間に行う,
    セッションを読めない間に行う,
    利用者を登録する,
    パスキーを登録する,
    利用者のアドレス,
    セッションの作成をずらす,
  };
};
