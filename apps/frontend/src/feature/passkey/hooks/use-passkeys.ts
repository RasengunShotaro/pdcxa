"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authClient } from "@/lib/auth/auth-client";
import { AUTH_MOCKING } from "@/lib/auth/mocking";
import {
  type ChangePasskeyResult,
  createPasskeyRequests,
  type Passkey,
  type PasskeyRequests,
  type RenamePasskeyInput,
} from "../passkey-requests";

export type { ChangePasskeyResult, Passkey, RenamePasskeyInput };

export type PasskeyList =
  | { readonly status: "loading" }
  | { readonly status: "error" }
  | { readonly status: "ready"; readonly passkeys: readonly Passkey[] };

export interface Passkeys {
  readonly list: PasskeyList;
  readonly reload: () => Promise<void>;
  readonly showAdded: (name: string) => Promise<void>;
  readonly renamePasskey: (
    input: RenamePasskeyInput,
  ) => Promise<ChangePasskeyResult>;
  readonly deletePasskey: (id: string) => Promise<ChangePasskeyResult>;
}

const MOCK_PASSKEYS: readonly Passkey[] = [
  {
    id: "passkey_mac",
    name: "Mac の Chrome",
    createdAt: new Date("2026-11-04T09:30:00+09:00"),
  },
  {
    id: "passkey_iphone",
    name: "iPhone の Safari",
    createdAt: new Date("2026-12-12T20:15:00+09:00"),
  },
];

const mockRequests: PasskeyRequests = {
  list: async () => MOCK_PASSKEYS,
  rename: async () => ({ ok: true }),
  remove: async () => ({ ok: true }),
};

const requests = AUTH_MOCKING
  ? mockRequests
  : createPasskeyRequests(authClient);

export const usePasskeys = (userId: string): Passkeys => {
  const queryClient = useQueryClient();
  const queryKey = ["passkeys", userId];
  const query = useQuery({
    queryKey,
    queryFn: requests.list,
    refetchOnMount: true,
    staleTime: AUTH_MOCKING ? Number.POSITIVE_INFINITY : 0,
  });

  const updateList = (
    update: (passkeys: readonly Passkey[]) => readonly Passkey[],
  ) =>
    queryClient.setQueryData<readonly Passkey[]>(
      queryKey,
      (passkeys) => passkeys && update(passkeys),
    );

  const reload = () => queryClient.invalidateQueries({ queryKey });

  const toList = (): PasskeyList => {
    if (query.data) {
      return { status: "ready", passkeys: query.data };
    }
    return { status: query.isError && !query.isFetching ? "error" : "loading" };
  };

  return {
    list: toList(),
    reload,
    showAdded: async (name) => {
      if (!AUTH_MOCKING) {
        await reload();
        return;
      }
      updateList((passkeys) => [
        ...passkeys,
        { id: crypto.randomUUID(), name, createdAt: new Date() },
      ]);
    },
    renamePasskey: async (input) => {
      const result = await requests.rename(input);
      if (result.ok) {
        updateList((passkeys) =>
          passkeys.map((passkey) =>
            passkey.id === input.id
              ? { ...passkey, name: input.name }
              : passkey,
          ),
        );
      }
      return result;
    },
    deletePasskey: async (id) => {
      const result = await requests.remove(id);
      if (result.ok) {
        updateList((passkeys) =>
          passkeys.filter((passkey) => passkey.id !== id),
        );
      }
      return result;
    },
  };
};
