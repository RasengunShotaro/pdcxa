"use client";

import { updateMe, updateMyImage } from "@/schema/api";
import { AUTH_MOCKING } from "./mocking";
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

const mockUpdateProfileName: UpdateProfileName = {
  updateProfileName: async () => undefined,
};

const connectedUpdateProfileName: UpdateProfileName = {
  updateProfileName: createUpdateProfileName({ updateMe }),
};

export const useUpdateProfileName = (): UpdateProfileName =>
  AUTH_MOCKING ? mockUpdateProfileName : connectedUpdateProfileName;

const mockUpdateProfilePicture: UpdateProfilePicture = {
  updateProfilePicture: async () => undefined,
};

const connectedUpdateProfilePicture: UpdateProfilePicture = {
  updateProfilePicture: async (image) => {
    await updateMyImage({ image });
  },
};

export const useUpdateProfilePicture = (): UpdateProfilePicture =>
  AUTH_MOCKING ? mockUpdateProfilePicture : connectedUpdateProfilePicture;

const useMockUpdateProfileHandle = (): UpdateProfileHandle => ({
  updateProfileHandle: async () => ({ ok: true }),
});

const useConnectedUpdateProfileHandle = (): UpdateProfileHandle => {
  const { user } = useCurrentUser();
  return {
    updateProfileHandle: createUpdateProfileHandle({
      updateMe,
      currentHandle: user?.userName ?? null,
    }),
  };
};

export const useUpdateProfileHandle: () => UpdateProfileHandle = AUTH_MOCKING
  ? useMockUpdateProfileHandle
  : useConnectedUpdateProfileHandle;
