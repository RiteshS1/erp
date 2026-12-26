import type { NextConfig } from "next";

/**
 * Cache Components: data is dynamic unless explicitly cached. Static page frames are
 * prerendered and request-dependent sections stream in behind Suspense, so stock and
 * order figures are never served stale.
 */
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
