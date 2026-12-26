"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useWebGL } from "@/lib/webgl";
import { exploring, free, onExplore, setExploring, setFree } from "@/scene/explore";

export function ExploreButton({ className = "btn btn-line", children }: { className?: string; children: React.ReactNode }) {
  if (!useWebGL()) return null;
  return (
    <button type="button" className={className} onClick={() => setExploring(true)}>
      {children}
    </button>
  );
}

// All that's on screen while exploring: how it works, the hour, and the way back.
export default function ExploreBar() {
  const on = useSyncExternalStore(onExplore, exploring, () => false);
  const back = useRef<HTMLButtonElement>(null);
  const path = usePathname();
  useEffect(() => () => setExploring(false), [path]);
  useEffect(() => {
    if (!on) return;
    const from = document.activeElement as HTMLElement | null;
    back.current?.focus({ preventScroll: true });
    // the page has to be visible again before it can take the focus back
    return () => void setTimeout(() => from?.focus({ preventScroll: true }), 80);
  }, [on]);

  if (!on) return null;
  return (
    <div role="dialog" aria-label="Exploring the city" className="explore-bar fixed inset-x-0 bottom-0 z-30 flex flex-wrap items-center justify-between gap-x-10 gap-y-4 px-(--gutter) pb-6 sm:pb-8">
      <p className="max-w-lg leading-snug">
        <span className="hidden sm:inline">Drag to turn and scroll to zoom. Point at a building to see which file it is, and click it to move closer.</span>
        <span className="sm:hidden">Drag to turn, pinch to zoom, and tap a building to see which file it is.</span>
      </p>
      <div className="pointer-events-auto flex flex-wrap items-center gap-x-10 gap-y-4">
        <label className="flex items-center gap-4 text-sm">
          Dusk
          <input type="range" aria-label="Time of day, from dusk to night" min={0} max={1} step={0.01} defaultValue={free.night} onChange={(e) => setFree({ night: +e.target.value })} className="!w-32 sm:!w-44" />
          Night
        </label>
        <button ref={back} type="button" className="btn btn-solid" onClick={() => setExploring(false)}>
          Back to the page
        </button>
      </div>
    </div>
  );
}
