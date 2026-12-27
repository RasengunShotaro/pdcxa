"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AUTH_MOCKING } from "@/lib/auth/mocking";

export interface Passkey {
  readonly id: string;
  readonly name: string | null;
  readonly createdAt: Date | null;
}

export type PasskeyList =
  | { readonly status: "loading" }
  | { readonly status: "error" }
  | { readonly status: "ready"; readonly passkeys: readonly Passkey[] };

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

interface PasskeyRequests {
  readonly list: () => Promise<readonly Passkey[]>;
  readonly rename: (input: RenamePasskeyInput) => Promise<ChangePasskeyResult>;
  readonly remove: (id: string) => Promise<ChangePasskeyResult>;
}

export interface Passkeys {
  readonly list: PasskeyList;
  readonly reload: () => Promise<void>;
  readonly showAdded: (name: string) => Promise<void>;
  readonly renamePasskey: (
    input: RenamePasskeyInput,
  ) => Promise<ChangePasskeyResult>;
  readonly deletePasskey: (id: string) => Promise<ChangePasskeyResult>;
}

const PASSKEYS_QUERY_KEY = ["passkeys"] as const;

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

const disconnectedRequests: PasskeyRequests = {
  list: async () => {
    throw new Error("パスキーの API につながっていません");
  },
  rename: async () => ({ ok: false, reason: "unknown" }),
  remove: async () => ({ ok: false, reason: "unknown" }),
};

export const usePasskeys = (): Passkeys => {
  const queryClient = useQueryClient();
  const requests = AUTH_MOCKING ? mockRequests : disconnectedRequests;
  const query = useQuery({
    queryKey: PASSKEYS_QUERY_KEY,
    queryFn: requests.list,
    staleTime: AUTH_MOCKING ? Number.POSITIVE_INFINITY : 0,
  });

  const updateList = (
    update: (passkeys: readonly Passkey[]) => readonly Passkey[],
  ) =>
    queryClient.setQueryData<readonly Passkey[]>(
      PASSKEYS_QUERY_KEY,
      (passkeys) => passkeys && update(passkeys),
    );

  const reload = () =>
    queryClient.invalidateQueries({ queryKey: PASSKEYS_QUERY_KEY });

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
