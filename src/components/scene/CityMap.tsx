"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { HUES } from "@/content/hues";
import { projects } from "@/content/projects";
import { drawPlan, PARK, SITE } from "@/scene/plan";
import { rigState } from "@/scene/stations";

// Beside each project: a small street map of the real plan, with where the camera stands and which way it looks. Every
// district on it is a way there, and the arrows go round one at a time.
const NAMES = [...projects.map((p) => p.title), "This website"];

export default function CityMap() {
  const plan = useMemo(() => drawPlan(), []);
  const you = useRef<SVGGElement>(null);
  const home = usePathname() === "/";
  const [at, setAt] = useState(-1); // the district on show, or none
  const [last, setLast] = useState(0); // what the arrows count from while the map fades out
  if (at >= 0 && at !== last) setLast(at);

  useEffect(() => {
    let raf = 0;
    let key = "";
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (you.current) you.current.style.visibility = rigState.drawing ? "" : "hidden"; // no camera, no mark for it
      const { x, z, angle } = rigState.camera;
      const k = Math.min(1, 12.6 / Math.max(Math.abs(x), Math.abs(z))); // someone outside the map stands at its edge
      you.current?.setAttribute("transform", `translate(${x * k} ${z * k}) rotate(${(angle * 180) / Math.PI})`);
      if (rigState.key === key) return;
      key = rigState.key;
      setAt(/^d\d$/.test(key) ? Number(key[1]) : -1);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const to = (i: number) => (i < 0 ? "/#projects" : i > SITE ? "/#layers" : home ? `/#d${i}` : i < SITE ? `/work/${projects[i].slug}/` : "/#d7");
  const step = (by: -1 | 1) => (
    <Link href={to(last + by)} aria-label={by < 0 ? "Previous project" : "Next project"} className="grid size-8 place-items-center rounded-[4px] text-muted transition-colors hover:bg-ink/10 hover:text-ink">
      <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d={by < 0 ? "M10 3.5L5.5 8L10 12.5" : "M6 3.5L10.5 8L6 12.5"} />
      </svg>
    </Link>
  );

  return (
    <nav aria-label="Projects on the map" data-show={at >= 0} className="city-map fixed bottom-8 right-(--gutter) z-20 hidden rounded-[6px] p-4 pb-2 wide:lg:block [@media(max-height:560px)]:hidden!">
      <svg viewBox="-13 -13 26 26" className="size-28 overflow-visible">
        <rect x={PARK.x} y={PARK.z} width={PARK.w} height={PARK.d} rx="0.2" className="fill-ink/10" />
        {plan.districts.map((d, i) => (
          <Link key={NAMES[i]} href={to(i)} data-on={i === at} aria-current={i === at ? "true" : undefined} style={{ "--hue": HUES[i] } as React.CSSProperties} aria-label={NAMES[i]}>
            <title>{NAMES[i]}</title>
            <rect x={d.x} y={d.z} width={d.w} height={d.d} fill="transparent" />
            <path d={plan.blocks.filter((b) => b.district === i).map((b) => `M${b.x.toFixed(2)} ${b.z.toFixed(2)}h${b.w.toFixed(2)}v${b.d.toFixed(2)}h${(-b.w).toFixed(2)}z`).join("")} />
            <circle cx={plan.plazas[i].x} cy={plan.plazas[i].z} r="1.35" />
          </Link>
        ))}
        <g ref={you}>
          <path d="M0 0L6 -2.6A6.5 6.5 0 0 1 6 2.6Z" className="fill-ink/20" />
          <circle r="0.62" className="fill-ink" />
        </g>
      </svg>
      <div className="mt-2 flex items-center justify-between">
        {step(-1)}
        <span className="text-sm tabular-nums text-muted">
          {last + 1} of {SITE + 1}
        </span>
        {step(1)}
      </div>
    </nav>
  );
}
