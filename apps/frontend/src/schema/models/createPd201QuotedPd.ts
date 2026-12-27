import type { CreatePd201QuotedPdMentionsItem } from './createPd201QuotedPdMentionsItem';

/**
 * @nullable
 */
export type CreatePd201QuotedPd = {
  id: string;
  content: string;
  createdAt: string;
  userId: string;
  mentions: CreatePd201QuotedPdMentionsItem[];
} | null;
