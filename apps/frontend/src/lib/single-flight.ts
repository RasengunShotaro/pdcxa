export type SingleFlight = (task: () => Promise<void>) => Promise<void>;

export const createSingleFlight = (): SingleFlight => {
  let running: Promise<void> | null = null;
  return (task) => {
    running ??= task().finally(() => {
      running = null;
    });
    return running;
  };
};
