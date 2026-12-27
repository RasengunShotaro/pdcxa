import type { LikeUser } from "../types";

interface LikeUserSource {
  id: string;
  displayName: string | null;
  imageUrl: string | null;
}

export const buildLikeUser = (user: LikeUserSource | null): LikeUser => ({
  userId: user?.id ?? "",
  userFullName: user?.displayName ?? "",
  imageUrl: user?.imageUrl ?? "",
  userName: "",
});
