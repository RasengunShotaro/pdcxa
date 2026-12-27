"use client";

import { AUTH_MOCKING } from "./mocking";

export interface UpdateProfileNameInput {
  readonly firstName: string;
  readonly lastName: string;
}

export interface UpdateProfileName {
  readonly updateProfileName: (input: UpdateProfileNameInput) => Promise<void>;
}

export interface UpdateProfilePicture {
  readonly updateProfilePicture: (image: Blob) => Promise<void>;
}

export type UpdateProfileHandleFailureReason = "taken" | "unknown";

export type UpdateProfileHandleResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: UpdateProfileHandleFailureReason };

export interface UpdateProfileHandle {
  readonly updateProfileHandle: (
    handle: string,
  ) => Promise<UpdateProfileHandleResult>;
}

const failAsDisconnected = async (): Promise<never> => {
  throw new Error("プロフィールの API につながっていません");
};

const mockUpdateProfileName: UpdateProfileName = {
  updateProfileName: async () => undefined,
};

const disconnectedUpdateProfileName: UpdateProfileName = {
  updateProfileName: failAsDisconnected,
};

export const useUpdateProfileName = (): UpdateProfileName =>
  AUTH_MOCKING ? mockUpdateProfileName : disconnectedUpdateProfileName;

const mockUpdateProfilePicture: UpdateProfilePicture = {
  updateProfilePicture: async () => undefined,
};

const disconnectedUpdateProfilePicture: UpdateProfilePicture = {
  updateProfilePicture: failAsDisconnected,
};

export const useUpdateProfilePicture = (): UpdateProfilePicture =>
  AUTH_MOCKING ? mockUpdateProfilePicture : disconnectedUpdateProfilePicture;

const mockUpdateProfileHandle: UpdateProfileHandle = {
  updateProfileHandle: async () => ({ ok: true }),
};

const disconnectedUpdateProfileHandle: UpdateProfileHandle = {
  updateProfileHandle: async () => ({ ok: false, reason: "unknown" }),
};

export const useUpdateProfileHandle = (): UpdateProfileHandle =>
  AUTH_MOCKING ? mockUpdateProfileHandle : disconnectedUpdateProfileHandle;
