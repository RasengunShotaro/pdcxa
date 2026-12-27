interface ArrivalWatchInput {
  readonly hasArrived: () => boolean;
  readonly loadPage: () => void;
  readonly limitMs: number;
}

export interface ArrivalWatch {
  readonly start: () => void;
  readonly settle: () => void;
}

export const createArrivalWatch = ({
  hasArrived,
  loadPage,
  limitMs,
}: ArrivalWatchInput): ArrivalWatch => {
  let timer: ReturnType<typeof setTimeout> | null = null;

  const stop = (): boolean => {
    if (timer === null) {
      return false;
    }
    clearTimeout(timer);
    timer = null;
    return true;
  };

  const settle = (): void => {
    if (stop() && !hasArrived()) {
      loadPage();
    }
  };

  return {
    start: () => {
      stop();
      timer = setTimeout(settle, limitMs);
    },
    settle,
  };
};
