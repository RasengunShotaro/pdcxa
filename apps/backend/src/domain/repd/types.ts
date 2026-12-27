import type { Mention } from "../mention/mention";

export type RePdLike = {
  readonly userId: string;
};

export type RawRePd = {
  readonly id: string;
  readonly content: string;
  readonly createdAt: Date;
  readonly userId: string;
  readonly pdId: string;
  readonly likeCount: number;
  readonly likes: RePdLike[];
  readonly mentions: Mention[];
};

export type RePdDetail = RawRePd & {
  readonly isMyRePd: boolean;
};

export type NewRePd = {
  readonly pdId: string;
  readonly content: string;
  readonly userId: string;
  readonly createdAt: Date;
  readonly mentions: readonly Mention[];
};
