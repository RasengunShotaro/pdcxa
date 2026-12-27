import { describe, expect, it } from "vitest";
import { createSessionExpiredHandler } from "./session-expired";

const openPage = (pathname: string) => {
  const visited: string[] = [];
  const handleSessionExpired = createSessionExpiredHandler({
    currentPathname: () => pathname,
    moveTo: (path) => visited.push(path),
  });
  return { visited, handleSessionExpired };
};

describe("createSessionExpiredHandler", () => {
  it("ログインが切れていると分かると、ログイン画面へ移る", () => {
    const { visited, handleSessionExpired } = openPage("/profile");

    handleSessionExpired();

    expect(visited).toEqual(["/signin"]);
  });

  it("同時に出した複数の要求が断られても、移るのは 1 回だけ", () => {
    const { visited, handleSessionExpired } = openPage("/");

    handleSessionExpired();
    handleSessionExpired();
    handleSessionExpired();

    expect(visited).toEqual(["/signin"]);
  });

  it.each(["/signin", "/signup"])(
    "ログイン前の画面 %s では、その場に留まる",
    (pathname) => {
      const { visited, handleSessionExpired } = openPage(pathname);

      handleSessionExpired();

      expect(visited).toEqual([]);
    },
  );
});
