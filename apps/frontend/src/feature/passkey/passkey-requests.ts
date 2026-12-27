import * as v from "valibot";
import type { AuthApi } from "@/lib/auth/auth-client";
import type { AddPasskey } from "./add-passkey";
import { toAddPasskeyFailure, toChangePasskeyFailure } from "./passkey-failure";

export interface Passkey {
  readonly id: string;
  readonly name: string | null;
  readonly createdAt: Date | null;
}

export type ChangePasskeyResult =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly reason: "notFresh" | "offline" | "unknown";
    };

export interface RenamePasskeyInput {
  readonly id: string;
  readonly name: string;
}

export interface PasskeyRequests {
  readonly list: () => Promise<readonly Passkey[]>;
  readonly rename: (input: RenamePasskeyInput) => Promise<ChangePasskeyResult>;
  readonly remove: (id: string) => Promise<ChangePasskeyResult>;
}

const passkeysSchema = v.array(
  v.object({
    id: v.string(),
    name: v.nullish(v.string(), null),
    createdAt: v.nullish(v.date(), null),
  }),
);

export const createPasskeyRequests = (client: AuthApi): PasskeyRequests => ({
  list: async () => {
    const { data, error } = await client.passkey.listUserPasskeys();
    if (error) {
      throw new Error(`パスキーの一覧を読めない: ${error.status}`);
    }
    return v.parse(passkeysSchema, data);
  },
  rename: async ({ id, name }) => {
    const { error } = await client.passkey.updatePasskey({ id, name });
    return error
      ? { ok: false, reason: toChangePasskeyFailure(error) }
      : { ok: true };
  },
  remove: async (id) => {
    const { error } = await client.passkey.deletePasskey({ id });
    return error
      ? { ok: false, reason: toChangePasskeyFailure(error) }
      : { ok: true };
  },
});

export const createAddPasskey =
  (client: AuthApi): AddPasskey =>
  async (name) => {
    const { error } = await client.passkey.addPasskey({ name });
    return error
      ? { ok: false, reason: toAddPasskeyFailure(error) }
      : { ok: true };
  };
