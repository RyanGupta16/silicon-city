"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { Component, type ReactNode } from "react";
import { projects } from "@/content/projects";
import { useWebGL } from "@/lib/webgl";
import { setExploring } from "@/scene/explore";

// WebGL is client-only; the static HTML ships without it.
const Scene = dynamic(() => import("./Scene"), { ssr: false });

// Static stand-in for browsers without WebGL (or if the scene crashes): a render of the city.
function Poster() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 bg-cover bg-[74%_center] wide:bg-center"
      style={{ backgroundImage: "url(/poster.jpg)" }}
    >
      <div className="absolute inset-0 hidden bg-[linear-gradient(to_right,color-mix(in_srgb,var(--paper)_88%,transparent)_10%,color-mix(in_srgb,var(--paper)_62%,transparent)_30%,transparent_48%)] wide:block" />
    </div>
  );
}

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <Poster /> : this.props.children;
  }
}

// Lives in the root layout so the canvas survives navigation: opening a project is one continuous move.
export default function SceneCanvas() {
  const pathname = usePathname();
  const router = useRouter();
  const gl = useWebGL();
  const slug = pathname.match(/^\/work\/([^/]+)/)?.[1];
  const work = slug ? projects.findIndex((p) => p.slug === slug) : -1;
  const enter = (i: number) => {
    setExploring(false);
    router.push(i < projects.length ? `/work/${projects[i].slug}/` : "/#layers");
  };

  return (
    <div id="scene" aria-hidden className="fixed inset-0 z-0">
      {gl ? (
        <SceneBoundary>
          <Scene work={work} onEnter={enter} />
        </SceneBoundary>
      ) : (
        <Poster />
      )}
      {/* reduced-motion camera cuts fade through this */}
      <div id="scene-fade" className="pointer-events-none absolute inset-0 bg-paper opacity-0" />
    </div>
  );
}
