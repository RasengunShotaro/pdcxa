import { createStoredValue } from "@/lib/browser-storage";

const stored = createStoredValue({
  kind: "localStorage",
  key: "pdcxa.passkey-prompt-postponed-at",
});

const parseDate = (value: string | null): Date | null => {
  if (value === null) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const 案内を後にした日時 = {
  読む: (): Date | null => parseDate(stored.read()),
  残す: (date: Date): void => stored.write(date.toISOString()),
};
