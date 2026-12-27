const ENTER_TRANSITION_SELECTOR = "[data-enter-app]";

export const アプリへ入る演出が終わったら呼ぶ = (
  callback: () => void,
): (() => void) => {
  if (!document.querySelector(ENTER_TRANSITION_SELECTOR)) {
    callback();
    return () => {};
  }
  const observer = new MutationObserver(() => {
    if (!document.querySelector(ENTER_TRANSITION_SELECTOR)) {
      observer.disconnect();
      callback();
    }
  });
  observer.observe(document.body, { childList: true });
  return () => observer.disconnect();
};
