"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { projects } from "@/content/projects";
import { rigState } from "@/scene/stations";

const LABELS: Record<string, string> = {
  package: "PKG · QFP-88 · SEALED",
  floorplan: "DIE · 7 BLOCKS · 24×24 mm",
  about: "DIE · OPERATOR",
  contact: "I/O · PAD RING",
  "r-hero": "DOC · DATASHEET · RÉSUMÉ",
  "r-body": "DOC · DATASHEET · RÉSUMÉ",
};
projects.forEach((p, i) => (LABELS[`d${i}`] = `${p.district.part} · ${p.district.name.toUpperCase()}`));

const um = (v: number) => Math.round((v + 12) * 1000).toLocaleString("en-US");

// Chip-vernacular readout: current block, die coordinates of the camera target in µm, scroll as a scan chain.
export default function Hud() {
  const label = useRef<HTMLSpanElement>(null);
  const coords = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const onResume = usePathname().startsWith("/resume");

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
    <div className="pointer-events-none fixed inset-0 z-20 font-mono text-[11px] tracking-widest text-muted [text-shadow:0_1px_3px_#000,0_0_8px_#000]">
      {/* scrim: keeps the readouts legible over bright towers and over panels scrolling beneath */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-wafer from-60% to-transparent sm:h-20 sm:from-40%" />
      <div aria-hidden className="absolute left-4 top-4 z-10 flex flex-col gap-1 sm:left-6 sm:top-6">
        <span className="text-copper">RG-2026</span>
        <span ref={label} className="text-ink" />
      </div>
      <div className="absolute right-4 top-4 z-10 flex items-start gap-6 sm:right-6 sm:top-6">
        <div aria-hidden className="hidden text-right sm:block">
          <span ref={coords} />
          <div>CLK 3.20 GHz · VDD 0.75 V</div>
        </div>
        {/* Always-on résumé pad: a recruiter is one click from the datasheet on every page. */}
        {!onResume && (
          <Link
            href="/resume/"
            className="pointer-events-auto flex items-center gap-2 border border-copper/60 bg-wafer/80 px-3 py-2 text-copper backdrop-blur-md transition-colors [text-shadow:none] hover:bg-copper/20 hover:text-ink"
          >
            <span aria-hidden className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping bg-pulse opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex size-1.5 bg-pulse" />
            </span>
            RÉSUMÉ
          </Link>
        )}
      </div>
      <div aria-hidden className="absolute bottom-6 right-4 top-24 w-px bg-white/10 sm:right-6">
        <div ref={bar} className="h-full w-px origin-top bg-pulse" />
      </div>
    </div>
  );
}
