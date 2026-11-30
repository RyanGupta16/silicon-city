import type { MetadataRoute } from "next";
import { projects } from "@/content/projects";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/resume/`, changeFrequency: "monthly", priority: 0.9 },
    ...projects.map((p) => ({ url: `${SITE_URL}/work/${p.slug}/`, changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
}
