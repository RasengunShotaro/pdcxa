export type AddPasskeyResult =
  | { ok: true }
  | {
      ok: false;
      reason: "cancelled" | "alreadyRegistered" | "notFresh" | "unknown";
    };

export type AddPasskey = (name: string) => Promise<AddPasskeyResult>;
