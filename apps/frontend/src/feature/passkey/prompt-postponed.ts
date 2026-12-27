const STORAGE_KEY = "pdcxa.passkey-prompt-postponed-at";

const parseDate = (value: string | null): Date | null => {
  if (value === null) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const readStorage = (): string | null => {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

const writeStorage = (value: string): void => {
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    return;
  }
};

export const 案内を後にした日時 = {
  読む: (): Date | null => parseDate(readStorage()),
  残す: (date: Date): void => writeStorage(date.toISOString()),
};
