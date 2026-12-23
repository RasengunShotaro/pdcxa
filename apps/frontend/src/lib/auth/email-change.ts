import type { EmailChangeFailureReason } from "./email-change-failure";

export interface EmailAddressEntry {
  readonly id: string;
  readonly emailAddress: string;
  readonly isVerified: boolean;
  readonly sendCode: () => Promise<void>;
  readonly verifyCode: (code: string) => Promise<boolean>;
  readonly remove: () => Promise<void>;
}

interface EmailAddressBook {
  readonly primaryId: string | null;
  readonly addresses: readonly EmailAddressEntry[];
}

export interface EmailAccount {
  readonly load: () => Promise<EmailAddressBook>;
  readonly add: (email: string) => Promise<EmailAddressEntry>;
  readonly setPrimary: (id: string) => Promise<string | null>;
  readonly isOnline: () => boolean;
}

interface EmailChanged {
  readonly ok: true;
  readonly step: "changed";
  readonly previousEmail: "removed" | "remains";
}

interface EmailChangeFailed {
  readonly ok: false;
  readonly reason: EmailChangeFailureReason;
}

export type StartEmailChangeResult =
  | { readonly ok: true; readonly step: "codeSent" }
  | EmailChanged
  | EmailChangeFailed;

export type ConfirmEmailChangeResult = EmailChanged | EmailChangeFailed;

interface StartEmailChangeInput {
  readonly account: EmailAccount;
  readonly email: string;
}

interface ConfirmEmailChangeInput extends StartEmailChangeInput {
  readonly code: string;
}

interface SwitchPrimaryInput {
  readonly account: EmailAccount;
  readonly book: EmailAddressBook;
  readonly target: EmailAddressEntry;
}

interface RemovePreviousInput {
  readonly account: EmailAccount;
  readonly previous: EmailAddressEntry | undefined;
}

interface FindAddressInput {
  readonly book: EmailAddressBook;
  readonly email: string;
}

const findAddress = ({
  book,
  email,
}: FindAddressInput): EmailAddressEntry | undefined =>
  book.addresses.find(
    (address) => address.emailAddress.toLowerCase() === email.toLowerCase(),
  );

const OFFLINE: EmailChangeFailed = { ok: false, reason: "offline" };

const removePrevious = async ({
  account,
  previous,
}: RemovePreviousInput): Promise<EmailChanged["previousEmail"]> => {
  if (!previous) {
    return "removed";
  }
  try {
    await previous.remove();
    return account.isOnline() ? "removed" : "remains";
  } catch {
    return "remains";
  }
};

const switchPrimary = async ({
  account,
  book,
  target,
}: SwitchPrimaryInput): Promise<EmailChanged | EmailChangeFailed> => {
  const primaryId = await account.setPrimary(target.id);
  if (primaryId !== target.id) {
    return account.isOnline() ? { ok: false, reason: "unknown" } : OFFLINE;
  }
  const previousEmail = await removePrevious({
    account,
    previous: book.addresses.find((address) => address.id === book.primaryId),
  });
  return { ok: true, step: "changed", previousEmail };
};

export const startEmailChange = async ({
  account,
  email,
}: StartEmailChangeInput): Promise<StartEmailChangeResult> => {
  const book = await account.load();
  if (!account.isOnline()) {
    return OFFLINE;
  }
  const existing = findAddress({ book, email });

  if (existing && existing.id === book.primaryId) {
    return { ok: false, reason: "sameAsCurrent" };
  }
  if (existing?.isVerified) {
    return switchPrimary({ account, book, target: existing });
  }

  const target = existing ?? (await account.add(email));
  await target.sendCode();
  return account.isOnline() ? { ok: true, step: "codeSent" } : OFFLINE;
};

export const confirmEmailChange = async ({
  account,
  email,
  code,
}: ConfirmEmailChangeInput): Promise<ConfirmEmailChangeResult> => {
  const book = await account.load();
  if (!account.isOnline()) {
    return OFFLINE;
  }
  const target = findAddress({ book, email });

  if (!target) {
    return { ok: false, reason: "unknown" };
  }
  if (target.id === book.primaryId) {
    return { ok: true, step: "changed", previousEmail: "remains" };
  }
  if (!target.isVerified && !(await target.verifyCode(code))) {
    return account.isOnline()
      ? { ok: false, reason: "incorrectCode" }
      : OFFLINE;
  }
  return switchPrimary({ account, book, target });
};
