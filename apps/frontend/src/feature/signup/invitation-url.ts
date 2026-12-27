export const INVITATION_TOKEN_PARAM = "token";

export const 招待のトークンを除いたURL = (href: string): string => {
  const url = new URL(href);
  url.searchParams.delete(INVITATION_TOKEN_PARAM);
  return url.toString();
};
