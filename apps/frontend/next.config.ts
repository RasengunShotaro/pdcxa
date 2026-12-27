import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  rewrites: async () =>
    process.env.NODE_ENV === "development"
      ? [
          {
            source: "/api/:path*",
            destination: "http://localhost:8787/api/:path*",
          },
        ]
      : [],
  experimental: {
    optimizePackageImports: [
      "@clerk/nextjs",
      "@clerk/localizations",
      "@clerk/backend",
      "lucide-react",
      "@radix-ui/react-avatar",
      "@radix-ui/react-dropdown-menu",
      "@radix-ui/react-dialog",
      "@radix-ui/react-popover",
      "@radix-ui/react-separator",
      "@radix-ui/react-tooltip",
    ],
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
};

export default nextConfig;

import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

if (!process.env.VITEST && !process.env.STORYBOOK) {
  initOpenNextCloudflareForDev();
}
