"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion, rigState } from "@/scene/stations";

// What the code is written in. One language after another lights its own buildings in the city, until you point at one.

type Language = { kind: number; name: string; lines: number };
const EACH = 2600; // ms for each on the tour

export default function Languages({ rows }: { rows: Language[] }) {
  const [on, setOn] = useState(-1);
  const held = useRef(false);
  const most = rows[0].lines;

  useEffect(() => {
    const still = prefersReducedMotion();
    let i = -1;
    const id = setInterval(() => {
      const here = rigState.key === "code" && !rigState.explore;
      if (here && held.current) return;
      held.current = false;
      i = here && !still ? (i + 1) % rows.length : -1;
      show(i < 0 ? -1 : rows[i].kind);
    }, EACH);
    const show = (kind: number) => {
      rigState.kind = kind;
      setOn(kind);
    };
    return () => {
      clearInterval(id);
      rigState.kind = -1;
    };
  }, [rows]);

  const hold = (kind: number) => () => {
    held.current = kind >= 0;
    if (kind < 0) return;
    rigState.kind = kind;
    setOn(kind);
  };

  return (
    <ul className="mt-6 border-b border-ink/20 sm:mt-7" onPointerLeave={hold(-1)}>
      {rows.map((r) => (
        <li key={r.kind} className="border-t border-ink/20">
          <button
            type="button"
            aria-pressed={on === r.kind}
            onPointerEnter={hold(r.kind)}
            onClick={hold(r.kind)}
            onFocus={hold(r.kind)}
            onBlur={hold(-1)}
            className={`grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-2.5 text-left transition-colors duration-300 wide:grid-cols-[11.5rem_1fr_4rem] ${on < 0 || on === r.kind ? "text-ink" : "text-muted"}`}
          >
            <span className="font-medium">{r.name}</span>
            <span className="text-right text-sm tabular-nums sm:text-base wide:order-last">{r.lines.toLocaleString("en")}</span>
            <span aria-hidden className="col-span-2 h-1 overflow-hidden rounded-full bg-ink/10 wide:col-span-1">
              <span className="block h-full rounded-full transition-colors duration-300" style={{ width: `${(r.lines / most) * 100}%`, background: on === r.kind ? "var(--accent)" : "color-mix(in srgb, var(--ink) 55%, transparent)" }} />
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
