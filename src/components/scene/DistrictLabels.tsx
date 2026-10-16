"use client";

import { useEffect, useRef } from "react";
import { projects } from "@/content/projects";
import { rigState } from "@/scene/stations";

const OVERVIEW = new Set(["floorplan", "about", "contact"]);

// Floorplan callouts: one label per district with a leader line down to the block, positioned from the
// scene's projected anchors (LabelProjector). Always on, so the die stays legible at every scroll position;
// the visited district's label grows and explains its animation.
export default function DistrictLabels({ onEnter }: { onEnter: (district: number) => void }) {
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const overview = OVERVIEW.has(rigState.key);
      const hidden = rigState.lift < 0.6; // still under the lid
      refs.current.forEach((el, i) => {
        if (!el) return;
        const [px, py, on] = rigState.labels.subarray(i * 3, i * 3 + 3);
        // keep labels clear of the screen edges and the HUD
        const x = Math.min(Math.max(px, 90), innerWidth - 110);
        const y = Math.min(Math.max(py, 170), innerHeight - 24);
        const f = rigState.focus[i];
        el.style.visibility = hidden || !on ? "hidden" : "visible";
        el.style.opacity = String(overview ? 1 : 0.35 + f * 0.65);
        el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%) scale(${overview ? 1 : 0.9 + f * 0.2})`;
        el.dataset.active = String(f > 0.5);
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {projects.map((p, i) => (
        <div
          key={p.slug}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className="group absolute left-0 top-0 flex origin-bottom flex-col items-center transition-opacity duration-500"
          style={{ visibility: "hidden" }}
        >
          <button
            type="button"
            onClick={() => onEnter(i)}
            className="pointer-events-auto cursor-pointer whitespace-nowrap border border-copper/50 bg-wafer/80 px-2.5 py-1.5 text-left font-mono backdrop-blur-sm transition-colors hover:border-pulse group-data-[active=true]:border-pulse"
          >
            <span className="flex items-center gap-2 text-[9px] tracking-widest text-copper group-data-[active=true]:text-pulse">
              <span>{String(i + 1).padStart(2, "0")}</span>
              <span className="hidden group-data-[active=true]:inline">· {p.district.part} · {p.district.name.toUpperCase()}</span>
            </span>
            <span className="mt-0.5 block font-sans text-xs font-semibold text-ink">{p.title}</span>
            <span className="mt-1 hidden max-w-60 whitespace-normal text-[9px] leading-snug tracking-wide text-pulse group-data-[active=true]:block">
              ◉ {p.district.signature}
            </span>
          </button>
          <span className="h-6 w-px bg-copper/60 group-data-[active=true]:h-10 group-data-[active=true]:bg-pulse" />
          <span className="size-1.5 rounded-full bg-copper group-data-[active=true]:bg-pulse" />
        </div>
      ))}
    </div>
  );
}
