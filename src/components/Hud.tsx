"use client";

import { useEffect, useRef } from "react";
import { projects } from "@/content/projects";
import { rigState } from "@/scene/stations";

const LABELS: Record<string, string> = {
  package: "PKG · QFP-88 · SEALED",
  floorplan: "DIE · 7 BLOCKS · 24×24 mm",
  about: "DIE · OPERATOR",
  contact: "I/O · PAD RING",
};
projects.forEach((p, i) => (LABELS[`d${i}`] = `${p.district.part} · ${p.district.name.toUpperCase()}`));

const um = (v: number) => Math.round((v + 12) * 1000).toLocaleString("en-US");

// Chip-vernacular readout: current block, die coordinates of the camera target in µm, scroll as a scan chain.
export default function Hud() {
  const label = useRef<HTMLSpanElement>(null);
  const coords = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (label.current) label.current.textContent = LABELS[rigState.key] ?? "";
      if (coords.current) coords.current.textContent = `X ${um(rigState.x)} µm  Y ${um(rigState.z)} µm`;
      if (bar.current) bar.current.style.transform = `scaleY(${rigState.progress})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-20 font-mono text-[11px] tracking-widest text-muted [text-shadow:0_1px_3px_#000,0_0_8px_#000]"
    >
      {/* scrim: keeps the readouts legible over bright towers and over panels scrolling beneath */}
      <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-wafer from-60% to-transparent sm:h-20 sm:from-40%" />
      <div className="absolute left-4 top-4 z-10 flex flex-col gap-1 sm:left-6 sm:top-6">
        <span className="text-copper">RG-2026</span>
        <span ref={label} className="text-ink" />
      </div>
      <div className="absolute right-4 top-4 z-10 hidden text-right sm:right-6 sm:top-6 sm:block">
        <span ref={coords} />
        <div>CLK 3.20 GHz · VDD 0.75 V</div>
      </div>
      <div className="absolute bottom-6 right-4 top-24 w-px bg-white/10 sm:right-6">
        <div ref={bar} className="h-full w-px origin-top bg-pulse" />
      </div>
    </div>
  );
}
