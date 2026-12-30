import type { MetadataRoute } from "next";

/** The public pages may be indexed; everything else needs a session. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: ["/$", "/login$", "/setup$"], disallow: "/" } };
}
