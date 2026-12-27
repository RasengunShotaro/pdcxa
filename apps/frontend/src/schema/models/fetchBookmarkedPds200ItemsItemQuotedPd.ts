import type { FetchBookmarkedPds200ItemsItemQuotedPdMentionsItem } from './fetchBookmarkedPds200ItemsItemQuotedPdMentionsItem';

/**
 * @nullable
 */
export type FetchBookmarkedPds200ItemsItemQuotedPd = {
  id: string;
  content: string;
  createdAt: string;
  userId: string;
  mentions: FetchBookmarkedPds200ItemsItemQuotedPdMentionsItem[];
} | null;
