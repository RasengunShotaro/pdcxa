export type PageAccess = "allow" | "toSignIn";

interface DecidePageAccessInput {
  readonly pathname: string;
  readonly hasSession: boolean;
}

export const SIGN_IN_PATH = "/signin";

const PATHS_BEFORE_SIGN_IN: readonly string[] = [SIGN_IN_PATH, "/signup"];

export const isBeforeSignIn = (pathname: string): boolean =>
  PATHS_BEFORE_SIGN_IN.includes(pathname);

const isRetired = (pathname: string): boolean =>
  pathname === "/signin/reset-password" ||
  pathname.startsWith("/signin/reset-password/");

export const decidePageAccess = ({
  pathname,
  hasSession,
}: DecidePageAccessInput): PageAccess => {
  if (isRetired(pathname)) {
    return "toSignIn";
  }
  return hasSession || isBeforeSignIn(pathname) || pathname.startsWith("/api/")
    ? "allow"
    : "toSignIn";
};
