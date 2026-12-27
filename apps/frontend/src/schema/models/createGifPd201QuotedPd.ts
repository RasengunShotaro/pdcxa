import type { CreateGifPd201QuotedPdMentionsItem } from './createGifPd201QuotedPdMentionsItem';

/**
 * @nullable
 */
export type CreateGifPd201QuotedPd = {
  id: string;
  content: string;
  createdAt: string;
  userId: string;
  mentions: CreateGifPd201QuotedPdMentionsItem[];
} | null;
