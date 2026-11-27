// Canonical origin for metadata, sitemap and robots. Set NEXT_PUBLIC_SITE_URL once a custom domain exists;
// on Vercel the production domain is used automatically.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? (vercel ? `https://${vercel}` : "http://localhost:3000")
).replace(/\/$/, "");

export const SITE_TITLE = "Ryan Gupta · Silicon City";
export const SITE_DESCRIPTION =
  "Portfolio of Ryan Gupta, engineer. A 3050 New York built on a silicon die: every project is a district you can fly into.";
