"use client";

import { useEffect, useRef, useState } from "react";
import type { Stage } from "@/content/pipelines";

const STEP_MS = 2200;

// A project's architecture as a live signal path: a packet walks the stages in order; pick any stage to hold it
// there and read what happens.
export default function SystemTrace({ stages, title }: { stages: Stage[]; title: string }) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const userPaused = useRef(false);

  // Run only while on screen, and never for reduced-motion readers unless they press play.
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(([e]) => setPlaying(e.isIntersecting && !userPaused.current), { threshold: 0.25 });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setAt((i) => (i + 1) % stages.length), STEP_MS);
    return () => clearInterval(id);
  }, [playing, stages.length]);

  const hold = (i: number) => {
    userPaused.current = true;
    setPlaying(false);
    setAt(i);
  };
  const toggle = () => {
    userPaused.current = playing;
    setPlaying(!playing);
  };

  return (
    <div ref={root}>
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted">Pick any step to stop there.</p>
        <button
          type="button"
          onClick={toggle}
          className="btn btn-line shrink-0"
        >
          {playing ? "Pause" : "Run"}
        </button>
      </div>

      <ol className="mt-5" aria-label={`How ${title} works`}>
        {stages.map((s, i) => {
          const on = i === at;
          const passed = i < at;
          return (
            <li key={s.name} className="relative pb-3 pl-8 last:pb-0">
              {/* the trace to the next stage, and the packet travelling along it */}
              {i < stages.length - 1 && (
                <span aria-hidden className={`absolute bottom-0 left-[7px] top-6 w-px ${passed ? "bg-ink/60" : "bg-ink/25"}`}>
                  {on && playing && (
                    <span className="trace-packet absolute -left-[2px] h-4 w-[5px] rounded-full bg-ink" />
                  )}
                </span>
              )}
              <span
                aria-hidden
                className={`absolute left-0 top-[11px] size-[15px] border transition-colors ${
                  on ? "border-ink bg-ink" : passed ? "border-ink/60 bg-paper" : "border-ink/50 bg-paper"
                }`}
              />
              <button
                type="button"
                onClick={() => hold(i)}
                aria-expanded={on}
                className={`w-full cursor-pointer border px-4 py-2 text-left transition-colors ${
                  on ? "border-ink/45 bg-ink/5" : "border-ink/10 hover:border-ink/40"
                } ${s.external ? "border-dashed" : ""}`}
              >
                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-medium">{s.name}</span>
                  {s.external && <span className="text-sm text-muted">not my code</span>}
                </span>
                {s.lanes && (
                  <span className="mt-2 flex flex-wrap gap-1.5">
                    {s.lanes.map((l, k) => (
                      <span
                        key={l}
                        className={`border px-2 py-0.5 text-[13px] ${on ? "lane-fire border-ink/40 text-ink" : "border-ink/15 text-muted"}`}
                        style={{ animationDelay: `${k * 120}ms` }}
                      >
                        {l}
                      </span>
                    ))}
                  </span>
                )}
                {/* every stage's text stays in the page (search and screen readers); only the open one shows */}
                <span className={on ? "mt-2 block leading-relaxed text-muted" : "sr-only"}>{s.detail}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
