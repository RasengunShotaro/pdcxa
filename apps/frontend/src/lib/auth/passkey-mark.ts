import { createStoredValue } from "@/lib/browser-storage";

const stored = createStoredValue({
  kind: "localStorage",
  key: "pdcxa.passkey-used",
});

export const パスキーの印 = {
  ある: (): boolean => stored.read() === "1",
  付ける: (): void => stored.write("1"),
  消す: (): void => stored.remove(),
};
