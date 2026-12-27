export const stayAt = (path: string): (() => void) => {
  const original = window.location.href;
  window.history.replaceState(window.history.state, "", path);
  return () => window.history.replaceState(window.history.state, "", original);
};
