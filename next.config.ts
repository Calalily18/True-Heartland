import type { NextConfig } from "next";
import { ASSESSMENT_HOME } from "./lib/siteMode";

/** Pages that send visitors to the assessment while it is the home page. */
const HIDDEN_PAGES = ["/assessment", "/about", "/services", "/services/:slug", "/blog", "/blog/:slug"];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io", pathname: "/images/**" }],
  },
  // While the assessment is the home page, "/" serves app/(assessment)/assessment.
  async rewrites() {
    return {
      beforeFiles: ASSESSMENT_HOME ? [{ source: "/", destination: "/assessment" }] : [],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    // Temporary, so browsers don't remember them once the full site is back.
    return ASSESSMENT_HOME ? HIDDEN_PAGES.map((source) => ({ source, destination: "/", permanent: false })) : [];
  },
};

export default nextConfig;
