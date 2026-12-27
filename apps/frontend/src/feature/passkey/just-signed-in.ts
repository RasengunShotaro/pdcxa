import { createStoredValue } from "@/lib/browser-storage";

const stored = createStoredValue({
  kind: "sessionStorage",
  key: "pdcxa.just-signed-in",
});

export const メールでログインした直後の印 = {
  ある: (): boolean => stored.read() === "1",
  付ける: (): void => stored.write("1"),
  消す: (): void => stored.remove(),
};
