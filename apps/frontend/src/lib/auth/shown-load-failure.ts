export interface ShownLoadFailure {
  readonly show: () => () => void;
  readonly isShown: () => boolean;
  readonly subscribe: (listener: () => void) => () => void;
}

export const createShownLoadFailure = (): ShownLoadFailure => {
  const listeners = new Set<() => void>();
  let shownCount = 0;

  const changeBy = (difference: 1 | -1): void => {
    shownCount += difference;
    for (const listener of listeners) {
      listener();
    }
  };

  return {
    show: () => {
      changeBy(1);
      return () => changeBy(-1);
    },
    isShown: () => shownCount > 0,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};

export const 画面の中で伝えている自分の情報の失敗 = createShownLoadFailure();
