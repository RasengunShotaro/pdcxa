import { randomBytes, randomUUID } from "node:crypto";
import type { Pool } from "pg";

export interface Member {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
  readonly userName: string;
}

const LETTERS_AND_DIGITS =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

const randomLetters = (length: number): string =>
  [...randomBytes(length)]
    .map((byte) => LETTERS_AND_DIGITS[byte % LETTERS_AND_DIGITS.length])
    .join("");

export const aMember = (overrides: Partial<Member> = {}): Member => {
  const key = randomLetters(8);
  return {
    id: `user_${randomLetters(27)}`,
    email: `${key.toLowerCase()}@example.com`,
    displayName: `山田 ${key}`,
    userName: `yamada_${key}`,
    ...overrides,
  };
};

interface PostInput {
  readonly author: Member;
  readonly content: string;
}

interface ReplyInput extends PostInput {
  readonly pdId: string;
}

interface PdLikeInput {
  readonly pdId: string;
  readonly by: Member;
}

interface RePdLikeInput {
  readonly rePdId: string;
  readonly by: Member;
}

export interface Records {
  readonly addMember: (overrides?: Partial<Member>) => Promise<Member>;
  readonly addPd: (input: PostInput) => Promise<string>;
  readonly addRePd: (input: ReplyInput) => Promise<string>;
  readonly likePd: (input: PdLikeInput) => Promise<void>;
  readonly likeRePd: (input: RePdLikeInput) => Promise<void>;
  readonly passElevenMinutes: (member: Member) => Promise<void>;
  readonly passTwoDays: (member: Member) => Promise<void>;
  readonly daysUntilSignedOut: (member: Member) => Promise<number>;
}

export const createRecords = (pool: Pool): Records => ({
  addMember: async (overrides) => {
    const member = aMember(overrides);
    await pool.query(
      `insert into users (id, email, email_verified, name, user_name, created_at)
       values ($1, $2, true, $3, $4, '2025-06-01T00:00:00Z')`,
      [member.id, member.email, member.displayName, member.userName],
    );
    return member;
  },
  addPd: async ({ author, content }) => {
    const id = randomUUID();
    await pool.query(
      `insert into pds (id, content, created_at, user_id)
       values ($1, $2, now() at time zone 'utc', $3)`,
      [id, content, author.id],
    );
    return id;
  },
  addRePd: async ({ pdId, author, content }) => {
    const id = randomUUID();
    await pool.query(
      `insert into repds (id, pd_id, content, created_at, user_id)
       values ($1, $2, $3, now() at time zone 'utc', $4)`,
      [id, pdId, content, author.id],
    );
    return id;
  },
  likePd: async ({ pdId, by }) => {
    await pool.query(
      "insert into pd_likes (target_pd_id, user_id) values ($1, $2)",
      [pdId, by.id],
    );
  },
  likeRePd: async ({ rePdId, by }) => {
    await pool.query(
      "insert into repd_likes (target_repd_id, user_id) values ($1, $2)",
      [rePdId, by.id],
    );
  },
  passElevenMinutes: async ({ email }) => {
    await pool.query(
      `update sessions set created_at = created_at - interval '11 minutes'
       where user_id = (select id from users where email = $1)`,
      [email],
    );
  },
  passTwoDays: async ({ email }) => {
    await pool.query(
      `update sessions
       set created_at = created_at - interval '2 days',
           updated_at = updated_at - interval '2 days',
           expires_at = expires_at - interval '2 days'
       where user_id = (select id from users where email = $1)`,
      [email],
    );
  },
  daysUntilSignedOut: async ({ email }) => {
    const { rows } = await pool.query<{ days: number }>(
      `select extract(epoch from expires_at - now())::float8 / 86400 as days
       from sessions
       where user_id = (select id from users where email = $1)`,
      [email],
    );
    const [session, ...others] = rows;
    if (!session || others.length > 0) {
      throw new Error(`セッションが 1 つではない: ${rows.length} 件`);
    }
    return session.days;
  },
});
