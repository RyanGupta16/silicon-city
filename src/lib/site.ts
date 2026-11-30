// Canonical origin for metadata, sitemap and robots. Set NEXT_PUBLIC_SITE_URL once a custom domain exists;
// on Vercel the production domain is used automatically.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? (vercel ? `https://${vercel}` : "http://localhost:3000")
).replace(/\/$/, "");

export const SITE_TITLE = "Ryan Gupta · Software Engineer";
export const SITE_DESCRIPTION =
  "Ryan Gupta builds AI agents and the products around them: LLM pipelines, Python and TypeScript backends, full-stack apps. Explore seven shipped projects as districts of a city built on a silicon die.";
