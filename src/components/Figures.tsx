"use client";

import { useState, type ComponentType } from "react";
import { CURVES, FIELDS, FUNNEL, PASS, QINI, SCORES } from "@/content/results";

// One chart for each project that has a measured result, with its numbers underneath. The displays in the city draw the
// same data (src/scene/screens.ts); these are for reading, for phones and for screen readers.

const REST = "color-mix(in srgb, var(--ink) 42%, transparent)"; // whatever isn't the point of the chart
const FAINT = "color-mix(in srgb, var(--ink) 14%, transparent)";

function Qini() {
  return (
    <table className="w-full">
      <caption className="sr-only">Qini score of each estimator</caption>
      <tbody>
        {QINI.map(([name, score], i) => (
          <tr key={name} className={i ? "text-muted" : "font-medium"}>
            <th scope="row" className="whitespace-nowrap py-2 pr-5 text-left font-[inherit]">
              {name}
            </th>
            <td className="w-full border-l border-ink/25 py-2">
              <span className="block h-3 rounded-r-[4px]" style={{ width: `${(score / QINI[0][1]) * 100}%`, background: i ? REST : "var(--hue)" }} />
            </td>
            <td className="py-2 pl-4 text-right tabular-nums">{score.toFixed(3)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// One square for each field, the missed ones last.
function Fields() {
  const { right, all } = FIELDS;
  const cols = 40;
  return (
    <svg viewBox={`0 0 ${cols} ${all / cols}`} role="img" aria-label={`${right} of ${all} fields extracted correctly, ${all - right} missed`} className="block w-full">
      <path d={Array.from({ length: right }, (_, i) => `M${(i % cols) + 0.14} ${Math.floor(i / cols) + 0.14}h.72v.72h-.72z`).join("")} fill="var(--hue)" />
      <path d={Array.from({ length: all - right }, (_, k) => right + k).map((i) => `M${(i % cols) + 0.2} ${Math.floor(i / cols) + 0.2}h.6v.6h-.6z`).join("")} fill="none" stroke="var(--ink)" strokeWidth="0.12" />
    </svg>
  );
}

function Curves() {
  const last = CURVES[0][1].length - 1;
  const [at, setAt] = useState(last);
  const [low, high] = [10, 40];
  const top = (v: number) => `${((high - v) / (high - low)) * 100}%`;
  const color = (name: string) => (name === "GRU" ? "var(--hue)" : REST);
  const ranked = [...CURVES].sort((a, b) => a[1][at] - b[1][at]);
  return (
    <>
      <div className="grid gap-x-8 gap-y-5 sm:grid-cols-[1fr_8.5rem]">
        <div className="pb-7 pl-8">
          <div
            className="relative h-56 touch-pan-y"
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              setAt(Math.min(last, Math.max(0, Math.round(((e.clientX - box.left) / box.width) * last))));
            }}
            onPointerLeave={() => setAt(last)}
          >
            {[10, 20, 30, 40].map((v) => (
              <div key={v} className="absolute inset-x-0 h-px" style={{ top: top(v), background: FAINT }}>
                <span className="absolute -left-8 -translate-y-1/2 text-[13px] tabular-nums text-muted">{v}</span>
              </div>
            ))}
            <div className="absolute inset-y-0 w-px bg-ink/50" style={{ left: `${(at / last) * 100}%` }} />
            <svg viewBox={`0 0 ${last} ${high - low}`} preserveAspectRatio="none" role="img" aria-label="Perplexity falls with every epoch for all four models, and the GRU stays lowest throughout" className="absolute inset-0 h-full w-full overflow-visible">
              {CURVES.map(([name, values]) => (
                <polyline
                  key={name}
                  points={values.map((v, e) => `${e},${high - v}`).join(" ")}
                  fill="none"
                  stroke={color(name)}
                  strokeWidth={name === "GRU" ? 3 : 2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  strokeDasharray={name === "BiRNN" ? "2 5" : name === "LSTM" ? "9 5" : undefined}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
            {CURVES.map(([name, values]) => (
              <span key={name} className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-paper" style={{ left: `${(at / last) * 100}%`, top: top(values[at]), background: name === "GRU" ? "var(--hue)" : "var(--ink)" }} />
            ))}
            {CURVES[0][1].map((_, e) => (
              <span key={e} className={`absolute top-full mt-2 -translate-x-1/2 text-[13px] tabular-nums ${e === at ? "text-ink" : "text-muted"}`} style={{ left: `${(e / last) * 100}%` }}>
                {e + 1}
              </span>
            ))}
          </div>
        </div>
        {/* the key, in the order of the lines, with the values under the pointer */}
        <div>
          <p className="text-sm text-muted">After epoch {at + 1}</p>
          <ul className="mt-2 grid grid-cols-2 gap-x-8 sm:block">
            {[...ranked].reverse().map(([name, values]) => (
              <li key={name} className="flex items-center justify-between gap-3 border-t border-ink/15 py-1.5">
                <span className="flex items-center gap-2.5">
                  <svg aria-hidden viewBox="0 0 22 4" className="w-[22px]">
                    <path d="M1 2h20" stroke={color(name)} strokeWidth={name === "GRU" ? 3 : 2} strokeLinecap="round" strokeDasharray={name === "BiRNN" ? "2 5" : name === "LSTM" ? "9 5" : undefined} />
                  </svg>
                  {name}
                </span>
                <span className="tabular-nums">{values[at].toFixed(1)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Numbers head={["Epoch", ...CURVES.map(([name]) => name)]} rows={CURVES[0][1].map((_, e) => [e + 1, ...CURVES.map(([, v]) => v[e].toFixed(2))])} />
    </>
  );
}

function Scores() {
  const [on, setOn] = useState(-1);
  const step = 100 / SCORES.length;
  const most = Math.max(...SCORES);
  const range = (i: number) => `${i * step} to ${i === SCORES.length - 1 ? 100 : (i + 1) * step - 1}`;
  return (
    <>
      <p aria-live="off" className="text-sm tabular-nums text-muted">
        {on < 0 ? `A role needed ${PASS} to go further.` : `Score ${range(on)}: ${SCORES[on]} ${SCORES[on] === 1 ? "role" : "roles"}`}
      </p>
      <div className="mt-3 pb-7">
        <div className="relative flex h-52 items-end border-b border-ink/25" role="img" aria-label={`Scores of ${FUNNEL.scored} roles. ${FUNNEL.passed} reached ${PASS} or more.`} onPointerLeave={() => setOn(-1)}>
          {SCORES.map((n, i) => (
            <span key={i} className="flex h-full flex-1 items-end px-px" onPointerEnter={() => setOn(i)}>
              <span
                className="block w-full rounded-t-[3px] transition-opacity duration-150"
                style={{ height: `${(n / most) * 100}%`, background: i * step >= PASS ? "var(--hue)" : REST, opacity: on < 0 || on === i ? 1 : 0.55 }}
              />
            </span>
          ))}
          <span className="pointer-events-none absolute inset-y-0 border-l border-dashed border-ink/70" style={{ left: `${PASS}%` }}>
            <span className="absolute left-2 top-0 whitespace-nowrap text-sm">The bar, {PASS}</span>
          </span>
          {[0, 20, 40, 60, 80, 100].map((v) => (
            <span key={v} className={`absolute top-full mt-2 text-[13px] tabular-nums text-muted ${v === 0 ? "" : v === 100 ? "-translate-x-full" : "-translate-x-1/2"}`} style={{ left: `${v}%` }}>
              {v}
            </span>
          ))}
        </div>
      </div>
      <Numbers head={["Score", "Roles"]} rows={SCORES.map((n, i) => [range(i), n])} />
    </>
  );
}

// The same data as a table.
function Numbers({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-5 text-sm">
      <summary className="inline-block cursor-pointer text-muted underline decoration-ink/35 underline-offset-[0.3em] hover:text-ink">Show the numbers</summary>
      <table className="mt-4 w-full max-w-md tabular-nums">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="border-b border-ink/25 py-1.5 pr-4 text-left font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>
              {r.map((v, i) => (
                <td key={i} className="border-b border-ink/10 py-1.5 pr-4 text-muted">
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

const FIGURES: Record<string, { title: string; note: string; Chart: ComponentType }> = {
  recoverops: {
    title: "Causal models beat hand-set segments",
    note: "Qini score on a 20,000-row holdout: how much better a model chooses whom to contact than chance does. Higher is better.",
    Chart: Qini,
  },
  vigileai: {
    title: `${FIELDS.right} of ${FIELDS.all} fields extracted correctly`,
    note: "One square is one field: 28 in each of 20 synthetic reports, from the lowest of three runs. The misses are outlined at the end.",
    Chart: Fields,
  },
  echo: {
    title: "The GRU leads from the first epoch",
    note: "Perplexity on unseen stories after each epoch, seed 42: how unsure a model is of the next word. Lower is better.",
    Chart: Curves,
  },
  "mark-xlvii": {
    title: `${FUNNEL.passed} of ${FUNNEL.scored.toLocaleString("en")} roles reached the bar`,
    note: "The score Claude gave each role, in steps of five, 25 October to 22 December 2026.",
    Chart: Scores,
  },
};

export default function Figure({ slug }: { slug: string }) {
  const f = FIGURES[slug];
  if (!f) return null;
  return (
    <figure className="mt-12 border-t border-ink/20 pt-6">
      <h3 className="text-xl font-medium tracking-tight">{f.title}</h3>
      <div className="mt-6">
        <f.Chart />
      </div>
      <figcaption className="mt-5 text-sm leading-relaxed text-muted">{f.note}</figcaption>
    </figure>
  );
}
