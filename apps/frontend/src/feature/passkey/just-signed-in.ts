const STORAGE_KEY = "pdcxa.just-signed-in";

const withStorage = <T>(input: {
  readonly run: (storage: Storage) => T;
  readonly fallback: T;
}): T => {
  try {
    return input.run(window.sessionStorage);
  } catch {
    return input.fallback;
  }
};

export const メールでログインした直後の印 = {
  ある: (): boolean =>
    withStorage({
      run: (storage) => storage.getItem(STORAGE_KEY) === "1",
      fallback: false,
    }),
  付ける: (): void =>
    withStorage({
      run: (storage) => storage.setItem(STORAGE_KEY, "1"),
      fallback: undefined,
    }),
  消す: (): void =>
    withStorage({
      run: (storage) => storage.removeItem(STORAGE_KEY),
      fallback: undefined,
    }),
};
