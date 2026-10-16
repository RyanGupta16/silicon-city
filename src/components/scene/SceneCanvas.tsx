"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { projects } from "@/content/projects";

// WebGL is client-only; the static HTML ships without it.
const Scene = dynamic(() => import("./Scene"), { ssr: false });

// Lives in the root layout so the canvas survives navigation: entering a district is one continuous flight.
export default function SceneCanvas() {
  const pathname = usePathname();
  const router = useRouter();
  const slug = pathname.match(/^\/work\/([^/]+)/)?.[1];
  const work = slug ? projects.findIndex((p) => p.slug === slug) : -1;

  return (
    <div className="fixed inset-0 z-0">
      <Scene work={work} onEnter={(i) => router.push(`/work/${projects[i].slug}/`)} />
      {/* reduced-motion camera cuts fade through this */}
      <div id="scene-fade" className="pointer-events-none absolute inset-0 bg-wafer opacity-0" />
    </div>
  );
}
