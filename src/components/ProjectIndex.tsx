"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { HUES } from "@/content/hues";
import { projects } from "@/content/projects";
import { rigState } from "@/scene/stations";

// The list and the map answer each other: pointing at a row picks out its district, and pointing at a district picks out
// its row (rigState.lit, worked out in src/scene/CameraRig.tsx).
export default function ProjectIndex() {
  const list = useRef<HTMLUListElement>(null);
  const point = (i: number) => () => {
    rigState.hover = i;
  };
  useEffect(() => {
    const rows = Array.from(list.current!.querySelectorAll("a"));
    let shown = -1;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (rigState.lit === shown) return;
      shown = rigState.lit;
      rows.forEach((row, i) => (row.dataset.on = String(i === shown)));
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      rigState.hover = -1;
    };
  }, []);

  return (
    <ul ref={list} className="mt-7 border-b short:mt-3 border-ink/20" onPointerLeave={point(-1)}>
      {projects.map((p, i) => (
        <li key={p.slug} className="border-t border-ink/20">
          <Link
            href={`/work/${p.slug}/`}
            onPointerEnter={point(i)}
            onFocus={point(i)}
            onBlur={point(-1)}
            style={{ "--hue": HUES[i] } as React.CSSProperties}
            className="index-row flex items-baseline justify-between gap-4 py-2.5 sm:py-3 short:py-1"
          >
            <span className="flex shrink-0 items-center gap-3 text-lg font-medium tracking-tight sm:text-xl">
              <span aria-hidden className="size-2.5 rounded-[2px] bg-(--hue)" />
              {p.title}
            </span>
            <span className="text-right text-[13px] leading-tight text-muted sm:text-sm wide:hidden wide:lg:block">{p.kind}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
