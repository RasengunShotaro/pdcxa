"use client";

import { authClient } from "@/lib/auth/auth-client";
import { AUTH_MOCKING } from "@/lib/auth/mocking";
import { type AddPasskey, 追加した端末に印を残す } from "../add-passkey";
import { createAddPasskey } from "../passkey-requests";

const mockAddPasskey: AddPasskey = async () => ({ ok: true });

const addPasskey = 追加した端末に印を残す(
  AUTH_MOCKING ? mockAddPasskey : createAddPasskey(authClient),
);

export const useAddPasskey = (): { addPasskey: AddPasskey } => ({ addPasskey });
