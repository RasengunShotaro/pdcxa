"use client";

import { AUTH_MOCKING } from "@/lib/auth/mocking";
import { type AddPasskey, 追加した端末に印を残す } from "../add-passkey";

const mockAddPasskey: AddPasskey = async () => ({ ok: true });

const disconnectedAddPasskey: AddPasskey = async () => ({
  ok: false,
  reason: "unknown",
});

const addPasskey = 追加した端末に印を残す(
  AUTH_MOCKING ? mockAddPasskey : disconnectedAddPasskey,
);

export const useAddPasskey = (): { addPasskey: AddPasskey } => ({ addPasskey });
