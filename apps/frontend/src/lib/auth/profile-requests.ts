import type { UpdateMeBody } from "@/schema/models";
import { getApiErrorStatus } from "../api-error";

type UpdateMe = (body: UpdateMeBody) => Promise<unknown>;

export type UpdateProfileHandleFailureReason = "taken" | "unknown";

export type UpdateProfileHandleResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: UpdateProfileHandleFailureReason };

interface CreateUpdateProfileNameInput {
  readonly updateMe: UpdateMe;
}

interface CreateUpdateProfileHandleInput {
  readonly updateMe: UpdateMe;
  readonly currentHandle: string | null;
}

const TAKEN_STATUS = 409;

export const createUpdateProfileName =
  ({ updateMe }: CreateUpdateProfileNameInput) =>
  async (displayName: string): Promise<void> => {
    await updateMe({ displayName });
  };

export const createUpdateProfileHandle =
  ({ updateMe, currentHandle }: CreateUpdateProfileHandleInput) =>
  async (handle: string): Promise<UpdateProfileHandleResult> => {
    if (handle === currentHandle) {
      return { ok: true };
    }
    try {
      await updateMe({ userName: handle });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        reason: getApiErrorStatus(error) === TAKEN_STATUS ? "taken" : "unknown",
      };
    }
  };
