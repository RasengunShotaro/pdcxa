export interface OpenReverification {
  readonly open: () => void;
  readonly close: () => void;
  readonly isOpen: () => boolean;
  readonly subscribeClosed: (listener: () => void) => () => void;
}

export const createOpenReverification = (): OpenReverification => {
  const listeners = new Set<() => void>();
  let isOpen = false;

  return {
    open: () => {
      isOpen = true;
    },
    close: () => {
      if (!isOpen) {
        return;
      }
      isOpen = false;
      for (const listener of listeners) {
        listener();
      }
    },
    isOpen: () => isOpen,
    subscribeClosed: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};

export const 開いている本人確認 = createOpenReverification();
