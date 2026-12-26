import type { NextConfig } from "next";

/**
 * cacheComponents: nothing is cached unless asked for. The static frame of a page is sent
 * at once, and parts that need the user or the database stream in after it.
 * For an ERP that is the right default: a stale stock figure is worse than a slightly slower one.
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
