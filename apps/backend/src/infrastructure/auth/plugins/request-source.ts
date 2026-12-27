import type { BetterAuthOptions } from "better-auth";
import { getIP } from "better-auth/api";

const 接続元が分からない = "unknown";

export const 接続元を決める = ({
  headers,
  options,
}: {
  headers: Headers | undefined;
  options: BetterAuthOptions;
}): string => (headers ? getIP(headers, options) : null) ?? 接続元が分からない;

export const APIの要求の接続元 = (headers: Headers): string =>
  接続元を決める({
    headers,
    options: {
      advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] } },
    },
  });
