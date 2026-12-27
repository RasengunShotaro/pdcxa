export type UserDetail = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string;
  userName: string | null;
  badges: string[];
};

export type RawMention = {
  handle: string;
  userId: string;
};

export type Mention = RawMention & { userName: string };

export type RawQuotedPd = {
  id: string;
  content: string;
  createdAt: string;
  userId: string;
  mentions: RawMention[];
};

export type RawPd = {
  id: string;
  content: string;
  createdAt: string;
  userId: string;
  likeCount: number;
  replyCount: number;
  likes: { userId: string }[];
  mentions: RawMention[];
  isMyPd: boolean;
  isBookmarked: boolean;
  imageFileName: string | null;
  quotedPd: RawQuotedPd | null;
  quoteCount: number;
};

export type QuotedPd = Omit<RawQuotedPd, "mentions"> & {
  mentions: Mention[];
  userDetail: {
    userFullName: string;
    imageUrl: string;
    userName: string;
    badges: string[];
  };
};

export type LikeUser = {
  userId: string;
  userFullName: string;
  imageUrl: string;
  userName: string;
};

export type Pd = Omit<RawPd, "quotedPd" | "mentions"> & {
  mentions: Mention[];
  quotedPd: QuotedPd | null;
  userDetail: {
    id: string;
    userFullName: string;
    imageUrl: string;
    userName: string;
    badges: string[];
  };
  likeUserNames: string[];
  likeUsers: LikeUser[];
};

export type RawRePd = {
  id: string;
  pdId: string;
  content: string;
  createdAt: string;
  userId: string;
  likeCount: number;
  likes: { userId: string }[];
  mentions: RawMention[];
  isMyRePd: boolean;
};

export type RePd = Omit<RawRePd, "mentions"> & {
  mentions: Mention[];
  userDetail: {
    id: string;
    userFullName: string;
    imageUrl: string;
    userName: string;
    badges: string[];
  };
  likeUserNames: string[];
  likeUsers: LikeUser[];
};
