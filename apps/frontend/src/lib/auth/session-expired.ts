import { AUTH_MOCKING } from "./mocking";
import { isBeforeSignIn, SIGN_IN_PATH } from "./page-access";

export type HandleSessionExpired = () => void;

interface SessionExpiredPorts {
  readonly currentPathname: () => string;
  readonly moveTo: (path: string) => void;
}

export const createSessionExpiredHandler = ({
  currentPathname,
  moveTo,
}: SessionExpiredPorts): HandleSessionExpired => {
  let isMoving = false;
  return () => {
    if (isMoving || isBeforeSignIn(currentPathname())) {
      return;
    }
    isMoving = true;
    moveTo(SIGN_IN_PATH);
  };
};

export const handleSessionExpired: HandleSessionExpired = AUTH_MOCKING
  ? () => undefined
  : createSessionExpiredHandler({
      currentPathname: () => window.location.pathname,
      moveTo: (path) => window.location.replace(path),
    });
