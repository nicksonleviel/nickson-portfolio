import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo/site";

/**
 * Tells search engines what they may visit. The admin and API are always off
 * limits. Vercel preview deployments are blocked entirely so test copies of the
 * site never appear in search results.
 */
export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV === "preview") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
