import { createClerkClient } from "@clerk/backend";

export const テスト用のClerk = () =>
  createClerkClient({ secretKey: "sk_test_unused" });
