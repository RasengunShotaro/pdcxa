import { type SQL, type SQLWrapper, sql } from "drizzle-orm";
import { pdMentions, rePdMentions } from "#/db/schema";
import type { Mention } from "#/domain/mention/mention";

export const PDの宛先を集める = (pdId: SQLWrapper): SQL<Mention[]> =>
  sql<
    Mention[]
  >`(select coalesce(json_agg(json_build_object('handle', ${pdMentions.handle}, 'userId', ${pdMentions.userId}) order by ${pdMentions.handle}), '[]'::json) from ${pdMentions} where ${pdMentions.targetPdId} = ${pdId})`;

export const RePDの宛先を集める = (rePdId: SQLWrapper): SQL<Mention[]> =>
  sql<
    Mention[]
  >`(select coalesce(json_agg(json_build_object('handle', ${rePdMentions.handle}, 'userId', ${rePdMentions.userId}) order by ${rePdMentions.handle}), '[]'::json) from ${rePdMentions} where ${rePdMentions.targetRePdId} = ${rePdId})`;
