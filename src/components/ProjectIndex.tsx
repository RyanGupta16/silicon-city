"use client";

import Link from "next/link";
import { useEffect } from "react";
import { HUES } from "@/content/hues";
import { projects } from "@/content/projects";
import { rigState } from "@/scene/stations";

// Pointing at a project lights its district and dims the rest (src/scene/cityMaterial.ts).
export default function ProjectIndex() {
  const point = (i: number) => () => {
    rigState.hover = i;
  };
  useEffect(() => point(-1), []);

  return (
    <ul className="group/list mt-7 border-b short:mt-3 border-ink/20" onPointerLeave={point(-1)}>
      {projects.map((p, i) => (
        <li key={p.slug}>
          <Link
            href={`/work/${p.slug}/`}
            onPointerEnter={point(i)}
            onFocus={point(i)}
            onBlur={point(-1)}
            className="flex items-baseline justify-between gap-4 border-t border-ink/20 py-2.5 transition-opacity duration-200 hover:opacity-100! group-hover/list:opacity-45 sm:py-3 short:py-1"
          >
            <span className="flex shrink-0 items-center gap-3 text-lg font-medium tracking-tight sm:text-xl">
              <span aria-hidden className="size-2.5 rounded-[2px]" style={{ background: HUES[i] }} />
              {p.title}
            </span>
            <span className="text-right text-[13px] leading-tight text-muted sm:text-sm wide:hidden wide:lg:block">{p.kind}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
