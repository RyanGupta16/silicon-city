"use client";

import { useEffect, useRef } from "react";
import { useWebGL } from "@/lib/webgl";
import { rigState } from "@/scene/stations";

// How the site is made, as an exploded view: each part of the list has a line to its layer of the processor, which
// draws itself as the layers come apart (src/scene/CameraRig.tsx says where on screen they are).

type Part = { name: string; body: string };

export default function Anatomy({ parts }: { parts: Part[] }) {
  return (
    <ol className="mt-5 sm:mt-7 short:mt-3">
      {parts.map((p) => (
        <li key={p.name} data-part className="border-t border-ink/20 py-2.5 sm:py-3 short:py-1.5">
          <h3 className="font-medium">{p.name}</h3>
          <p className="mt-0.5 text-sm leading-relaxed text-muted sm:text-[0.95rem]">{p.body}</p>
        </li>
      ))}
      <li data-part className="border-t border-ink/20 py-2.5 sm:py-3 short:hidden">
        <h3 className="font-medium">The frame budget</h3>
        <Live />
      </li>
    </ol>
  );
}

// What the renderer behind this page is doing, twice a second.
function Live() {
  const drawn = useWebGL();
  const el = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const id = setInterval(() => {
      const { calls, triangles, frame } = rigState.stats;
      if (calls && el.current) el.current.textContent = `${Math.round(1000 / Math.max(1, frame))} frames a second on your screen right now, from ${calls} draw calls and ${(triangles / 1e6).toFixed(1)} million triangles.`;
    }, 500);
    return () => clearInterval(id);
  }, []);
  return (
    <p ref={el} className="mt-0.5 min-h-[3.2em] text-sm leading-relaxed tabular-nums text-muted sm:text-[0.95rem]">
      {drawn ? "60 frames a second. A slower machine gets a softer picture, not a slower one." : "This browser can\u2019t draw it live, so you\u2019re looking at a photograph of it."}
    </p>
  );
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));

export function Leaders() {
  const root = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = root.current!;
    const lines = Array.from(svg.querySelectorAll("path"));
    const ends = Array.from(svg.querySelectorAll("g"));
    const beside = matchMedia("(width >= 40rem) and (aspect-ratio >= 6/5)");
    const rows = document.querySelectorAll("[data-part]");
    let raf = 0;
    let shown = false;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const open = beside.matches && !rigState.explore ? clamp((rigState.apart - 0.86) / 0.13) : 0;
      if (open > 0 !== shown) {
        shown = open > 0;
        svg.style.visibility = shown ? "visible" : "hidden";
      }
      if (!shown) return;
      rows.forEach((row, i) => {
        // along the rule above its heading, out into the picture, and down or up to the layer
        const { left, right, top } = row.getBoundingClientRect();
        const [x, y] = [rigState.layers[i * 2], rigState.layers[i * 2 + 1]];
        const bend = right + Math.max(16, (x - right) * 0.3);
        const long = bend - left + Math.hypot(x - bend, y - top);
        const t = right ? clamp(open * 1.6 - i * 0.2) : 0; // no room for this row: no line either
        lines[i].setAttribute("d", `M${left} ${top + 0.5}H${bend.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`);
        lines[i].setAttribute("stroke-dasharray", `${(long * t).toFixed(1)} ${long.toFixed(1)}`);
        ends[i].setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${clamp(t * 5 - 4)})`);
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <svg ref={root} aria-hidden className="leaders pointer-events-none invisible fixed inset-0 h-full w-full">
      {[0, 1, 2, 3].map((i) => (
        <path key={i} fill="none" stroke="var(--ink)" strokeOpacity="0.6" strokeLinejoin="round" />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <circle r="7" fill="var(--paper)" fillOpacity="0.55" stroke="var(--ink)" strokeOpacity="0.6" />
          <circle r="2.5" fill="var(--ink)" />
        </g>
      ))}
    </svg>
  );
}
