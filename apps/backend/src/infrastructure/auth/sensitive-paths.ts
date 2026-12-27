export const 認証の入口 = "/api/auth";
export const ログインの経路 = "/sign-in/email-otp";
export const パスキーでのログインの経路 = "/passkey/verify-authentication";
export const ログアウトの経路 = "/sign-out";

export const 使う経路: readonly string[] = [
  "/email-otp/change-email",
  "/email-otp/request-email-change",
  "/email-otp/send-verification-otp",
  "/get-session",
  "/invitation/accept",
  "/invitation/check",
  "/passkey/delete-passkey",
  "/passkey/generate-authenticate-options",
  "/passkey/generate-register-options",
  "/passkey/list-user-passkeys",
  "/passkey/update-passkey",
  "/passkey/verify-registration",
  パスキーでのログインの経路,
  ログインの経路,
  ログアウトの経路,
];

export const 使わない経路: readonly string[] = [
  "/account-info",
  "/change-email",
  "/change-password",
  "/delete-user",
  "/delete-user/callback",
  "/email-otp/check-verification-otp",
  "/email-otp/request-password-reset",
  "/email-otp/reset-password",
  "/email-otp/verify-email",
  "/error",
  "/forget-password/email-otp",
  "/get-access-token",
  "/link-social",
  "/list-accounts",
  "/list-sessions",
  "/ok",
  "/refresh-token",
  "/request-password-reset",
  "/reset-password",
  "/revoke-other-sessions",
  "/revoke-session",
  "/revoke-sessions",
  "/send-verification-email",
  "/sign-in/email",
  "/sign-in/social",
  "/sign-up/email",
  "/unlink-account",
  "/update-session",
  "/update-user",
  "/verify-email",
  "/verify-password",
];

export const 再確認が要る経路: readonly string[] = [
  "/email-otp/change-email",
  "/email-otp/request-email-change",
  "/passkey/delete-passkey",
  "/passkey/generate-register-options",
  "/passkey/update-passkey",
  "/passkey/verify-registration",
];
