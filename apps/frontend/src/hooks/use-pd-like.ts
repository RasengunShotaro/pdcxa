"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Pd } from "@/feature/pd/types";
import { buildLikeUser } from "@/feature/pd/utils/build-like-user";
import { 自分のいいねを調べる } from "@/feature/pd/utils/my-like";
import { createPdLikeMutationOptions } from "@/feature/pd/utils/pd-like-mutation-options";
import { useCurrentUser } from "@/lib/auth/use-current-user";

export const usePdLike = ({ pd }: { pd: Pd }) => {
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();
  const myUserId = user?.id ?? "";
  const myLikeUser = buildLikeUser(user);

  const { mutate: toggleLike, isPending } = useMutation(
    createPdLikeMutationOptions({
      pd,
      queryClient,
      myUserId,
      myLikeUser,
    }),
  );

  return {
    myLike: 自分のいいねを調べる({
      likes: pd.likes,
      userId: user?.id ?? null,
    }),
    toggleLike,
    isPending,
  };
};
