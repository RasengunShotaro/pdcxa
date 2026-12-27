"use client";

import { useQueryClient } from "@tanstack/react-query";
import { updateMe, updateMyImage } from "@/schema/api";
import type { UpdateMeBody } from "@/schema/models";
import { AUTH_MOCKING } from "./mocking";
import { 変更後の自分の情報を表示する } from "./my-profile-cache";
import {
  createUpdateProfileHandle,
  createUpdateProfileName,
  type UpdateProfileHandleFailureReason,
  type UpdateProfileHandleResult,
} from "./profile-requests";
import { useCurrentUser } from "./use-current-user";

export type { UpdateProfileHandleFailureReason, UpdateProfileHandleResult };

export interface UpdateProfileName {
  readonly updateProfileName: (displayName: string) => Promise<void>;
}

export interface UpdateProfilePicture {
  readonly updateProfilePicture: (image: Blob) => Promise<void>;
}

export interface UpdateProfileHandle {
  readonly updateProfileHandle: (
    handle: string,
  ) => Promise<UpdateProfileHandleResult>;
}

const useUpdateMeAndShow = () => {
  const queryClient = useQueryClient();
  return async (body: UpdateMeBody): Promise<void> => {
    const response = await updateMe(body);
    if (response.status === 200) {
      変更後の自分の情報を表示する({ queryClient, changes: response.data });
    }
  };
};

const useMockUpdateProfileName = (): UpdateProfileName => ({
  updateProfileName: async () => undefined,
});

const useConnectedUpdateProfileName = (): UpdateProfileName => ({
  updateProfileName: createUpdateProfileName({
    updateMe: useUpdateMeAndShow(),
  }),
});

export const useUpdateProfileName: () => UpdateProfileName = AUTH_MOCKING
  ? useMockUpdateProfileName
  : useConnectedUpdateProfileName;

const useMockUpdateProfilePicture = (): UpdateProfilePicture => ({
  updateProfilePicture: async () => undefined,
});

const useConnectedUpdateProfilePicture = (): UpdateProfilePicture => {
  const queryClient = useQueryClient();
  return {
    updateProfilePicture: async (image) => {
      const response = await updateMyImage({ image });
      if (response.status === 200) {
        変更後の自分の情報を表示する({ queryClient, changes: response.data });
      }
    },
  };
};

export const useUpdateProfilePicture: () => UpdateProfilePicture = AUTH_MOCKING
  ? useMockUpdateProfilePicture
  : useConnectedUpdateProfilePicture;

const useMockUpdateProfileHandle = (): UpdateProfileHandle => ({
  updateProfileHandle: async () => ({ ok: true }),
});

const useConnectedUpdateProfileHandle = (): UpdateProfileHandle => {
  const { user } = useCurrentUser();
  const updateMeAndShow = useUpdateMeAndShow();
  return {
    updateProfileHandle: createUpdateProfileHandle({
      updateMe: updateMeAndShow,
      currentHandle: user?.userName ?? null,
    }),
  };
};

export const useUpdateProfileHandle: () => UpdateProfileHandle = AUTH_MOCKING
  ? useMockUpdateProfileHandle
  : useConnectedUpdateProfileHandle;
