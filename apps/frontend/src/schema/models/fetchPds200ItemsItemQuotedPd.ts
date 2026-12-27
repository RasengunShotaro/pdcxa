import type { FetchPds200ItemsItemQuotedPdMentionsItem } from './fetchPds200ItemsItemQuotedPdMentionsItem';

/**
 * @nullable
 */
export type FetchPds200ItemsItemQuotedPd = {
  id: string;
  content: string;
  createdAt: string;
  userId: string;
  mentions: FetchPds200ItemsItemQuotedPdMentionsItem[];
} | null;
