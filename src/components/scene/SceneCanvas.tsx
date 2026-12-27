"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { Component, type ReactNode, useEffect, useRef, useState } from "react";
import { glideTo } from "@/components/SmoothScroll";
import { projects } from "@/content/projects";
import { useWebGL } from "@/lib/webgl";
import { setExploring } from "@/scene/explore";
import { getStops, measureStops, rigState } from "@/scene/stations";

// WebGL is client-only; the static HTML ships without it.
const Scene = dynamic(() => import("./Scene"), { ssr: false });

// Static stand-in for browsers without WebGL (or if the scene crashes, or the graphics driver drops it): a render of the
// city. There's no camera then to say which section is on screen, so this does, for the menu and the map.
function Poster({ work }: { work: number }) {
  useEffect(() => {
    document.documentElement.toggleAttribute("data-photo", true); // lettering over the live city goes (globals.css)
    const look = () => {
      const nearest = getStops().reduce((a, b) => (Math.abs(b.at - scrollY) < Math.abs(a.at - scrollY) ? b : a), { key: "", at: Infinity });
      rigState.key = work >= 0 ? `d${work}` : nearest.key;
    };
    const measure = () => {
      measureStops();
      look();
    };
    const watch = new ResizeObserver(measure);
    watch.observe(document.body);
    addEventListener("scroll", look, { passive: true });
    return () => {
      document.documentElement.toggleAttribute("data-photo", false);
      watch.disconnect();
      removeEventListener("scroll", look);
    };
  }, [work]);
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

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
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
    if (i === work) return; // looked round from its own page, and back to it
    router.push(i < projects.length ? `/work/${projects[i].slug}/` : "/#layers");
  };

  // The driver can take the picture away at any time: a laptop changing graphics cards, a phone short of memory. When it
  // gives it back, everything drawn once and kept on the card (the studio's light) is gone, so the scene starts afresh.
  const root = useRef<HTMLDivElement>(null);
  const [lost, setLost] = useState(false);
  const [take, setTake] = useState(0);
  useEffect(() => {
    const el = root.current!;
    const change = (e: Event) => {
      const gone = e.type === "webglcontextlost";
      setLost(gone);
      if (gone) setExploring(false);
      else setTake((n) => n + 1);
    };
    for (const type of ["webglcontextlost", "webglcontextrestored"]) el.addEventListener(type, change, true); // they don't bubble
    return () => {
      for (const type of ["webglcontextlost", "webglcontextrestored"]) el.removeEventListener(type, change, true);
    };
  }, []);

  const photo = <Poster work={work} />;
  return (
    <div ref={root} id="scene" aria-hidden className="fixed inset-0 z-0">
      {gl ? (
        <SceneBoundary fallback={photo}>
          <Scene key={take} work={work} onEnter={enter} onOpen={() => glideTo("mouth")} />
          {lost && photo}
        </SceneBoundary>
      ) : (
        photo
      )}
      {/* reduced-motion camera cuts fade through this */}
      <div id="scene-fade" className="pointer-events-none absolute inset-0 bg-paper opacity-0" />
    </div>
  );
}
