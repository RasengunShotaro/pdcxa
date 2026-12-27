"use client";

import { AUTH_MOCKING } from "@/lib/auth/mocking";
import type { AddPasskey } from "../add-passkey";

const mockAddPasskey: AddPasskey = async () => ({ ok: true });

const disconnectedAddPasskey: AddPasskey = async () => ({
  ok: false,
  reason: "unknown",
});

export const useAddPasskey = (): { addPasskey: AddPasskey } => ({
  addPasskey: AUTH_MOCKING ? mockAddPasskey : disconnectedAddPasskey,
});
