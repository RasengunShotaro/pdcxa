type StorageKind = "localStorage" | "sessionStorage";

interface StoredValueInput {
  readonly kind: StorageKind;
  readonly key: string;
}

export interface StoredValue {
  readonly read: () => string | null;
  readonly write: (value: string) => void;
  readonly remove: () => void;
}

export const createStoredValue = ({
  kind,
  key,
}: StoredValueInput): StoredValue => ({
  read: () => {
    try {
      return window[kind].getItem(key);
    } catch {
      return null;
    }
  },
  write: (value) => {
    try {
      window[kind].setItem(key, value);
    } catch {
      return;
    }
  },
  remove: () => {
    try {
      window[kind].removeItem(key);
    } catch {
      return;
    }
  },
});
