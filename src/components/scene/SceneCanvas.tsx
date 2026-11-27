"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { Component, type ReactNode, useSyncExternalStore } from "react";
import { projects } from "@/content/projects";
import DistrictLabels from "./DistrictLabels";

// WebGL is client-only; the static HTML ships without it.
const Scene = dynamic(() => import("./Scene"), { ssr: false });

// Static stand-in for browsers without WebGL (or if the scene crashes): a render of the city.
function Poster() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 bg-cover bg-center opacity-60"
      style={{ backgroundImage: "url(/poster.jpg)" }}
    />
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

let webgl: boolean | undefined;
function hasWebGL() {
  if (webgl === undefined) {
    try {
      const c = document.createElement("canvas");
      webgl = !!(c.getContext("webgl2") ?? c.getContext("webgl"));
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
const noop = () => () => {};

// Lives in the root layout so the canvas survives navigation: entering a district is one continuous flight.
export default function SceneCanvas() {
  const pathname = usePathname();
  const router = useRouter();
  const gl = useSyncExternalStore(noop, hasWebGL, () => true);
  const slug = pathname.match(/^\/work\/([^/]+)/)?.[1];
  const work = slug ? projects.findIndex((p) => p.slug === slug) : -1;
  const enter = (i: number) => router.push(`/work/${projects[i].slug}/`);

  return (
    <div className="fixed inset-0 z-0">
      {gl ? (
        <SceneBoundary>
          <Scene work={work} onEnter={enter} />
          <DistrictLabels onEnter={enter} />
        </SceneBoundary>
      ) : (
        <Poster />
      )}
      {/* reduced-motion camera cuts fade through this */}
      <div id="scene-fade" className="pointer-events-none absolute inset-0 bg-wafer opacity-0" />
    </div>
  );
}
