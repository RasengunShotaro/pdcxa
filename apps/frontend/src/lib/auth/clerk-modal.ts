const CLERK_MODAL_SELECTOR = ".cl-modalBackdrop";

export const isInsideClerkModal = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest(CLERK_MODAL_SELECTOR) !== null;

export const isClerkModalOpen = (): boolean =>
  document.querySelector(CLERK_MODAL_SELECTOR) !== null;
