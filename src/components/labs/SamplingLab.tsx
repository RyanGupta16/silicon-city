"use client";

import { useState } from "react";
import { Slider, Verdict } from "./ui";

// Example scores for the next word; the softmax and the sampling are the real thing.
const WORDS: [string, number][] = [
  ["girl", 3.4],
  ["boy", 3.1],
  ["dog", 2.2],
  ["bird", 1.8],
  ["bear", 1.3],
  ["boat", 0.5],
  ["cloud", -0.1],
  ["spoon", -0.9],
];

function pick(p: number[]) {
  let r = Math.random();
  const i = p.findIndex((q) => (r -= q) < 0);
  return WORDS[Math.max(i, 0)][0];
}

export default function SamplingLab() {
  const [t, setT] = useState(0.8);
  const [drawn, setDrawn] = useState<string[]>([]);
  const exp = WORDS.map(([, s]) => Math.exp(s / t));
  const sum = exp.reduce((a, b) => a + b, 0);
  const p = exp.map((e) => e / sum);

  const draw = () => setDrawn([pick(p), ...drawn].slice(0, 8));
  const entropy = 2 ** -p.reduce((s, q) => s + (q > 0 ? q * Math.log2(q) : 0), 0);

  return (
    <div>
      <p className="text-xl leading-snug sm:text-2xl">
        Once upon a time there was a little <span className="border-b-2 border-accent text-accent">{drawn[0] ?? "…"}</span>
      </p>
      <ul className="mt-6 space-y-1.5">
        {WORDS.map(([w], i) => (
          <li key={w} className="grid grid-cols-[3.5rem_1fr_3rem] items-center gap-3 text-sm">
            <span className={drawn[0] === w ? "text-accent" : ""}>{w}</span>
            <span className="h-5 bg-ink/8">
              <span className="block h-full origin-left bg-accent transition-transform duration-300 motion-reduce:transition-none" style={{ transform: `scaleX(${p[i]})` }} />
            </span>
            <span className="text-right tabular-nums text-xs text-muted">{(p[i] * 100).toFixed(p[i] < 0.01 ? 1 : 0)}%</span>
          </li>
        ))}
      </ul>
      <div className="mt-6 grid gap-5 sm:grid-cols-[1fr_auto] sm:items-end">
        <Slider label="Temperature" value={t.toFixed(1)} number={t} min={0.1} max={2.5} step={0.1} onChange={(e) => setT(+e.target.value)} />
        <button type="button" onClick={draw} className="btn btn-solid justify-center">
          Pick a word
        </button>
      </div>
      <Verdict>
        {entropy < 1.6 ? "Nearly always the same word: safe, and repetitive." : entropy < 4.2 ? "A few sensible words compete." : "Almost anything goes. Stories drift."}
        {drawn.length > 1 && <span className="mt-1 block text-sm text-muted">Picked so far: {drawn.join(", ")}</span>}
      </Verdict>
    </div>
  );
}
