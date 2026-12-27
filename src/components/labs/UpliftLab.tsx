"use client";

import { useMemo, useState } from "react";
import { Choice, Slider, Verdict } from "./ui";

// Chance of paying if left alone, and if contacted. Made-up customers covering the four kinds a causal model
// separates: persuadable, would pay anyway, won't pay either way, and put off by being contacted.
const CUSTOMERS = [
  { id: "A", amount: 4200, alone: 0.91, asked: 0.93 },
  { id: "B", amount: 7800, alone: 0.22, asked: 0.61 },
  { id: "C", amount: 2600, alone: 0.88, asked: 0.9 },
  { id: "D", amount: 9900, alone: 0.72, asked: 0.55 },
  { id: "E", amount: 5400, alone: 0.31, asked: 0.66 },
  { id: "F", amount: 3100, alone: 0.94, asked: 0.94 },
  { id: "G", amount: 6700, alone: 0.05, asked: 0.09 },
  { id: "H", amount: 8800, alone: 0.35, asked: 0.58 },
  { id: "I", amount: 1900, alone: 0.79, asked: 0.86 },
];
const RULES = ["Most likely to pay", "Most changed by contact"] as const;
const ROW = 40;
const rupees = (v: number) => `${v < 0 ? "−" : ""}₹${Math.abs(Math.round(v)).toLocaleString("en-IN")}`;

export default function UpliftLab() {
  const [rule, setRule] = useState<(typeof RULES)[number]>(RULES[0]);
  const [budget, setBudget] = useState(4);

  const gain = (c: (typeof CUSTOMERS)[number]) => (c.asked - c.alone) * c.amount;
  const order = useMemo(
    () => [...CUSTOMERS].sort((a, b) => (rule === RULES[0] ? b.asked - a.asked : gain(b) - gain(a))).map((c) => c.id),
    [rule],
  );
  const total = CUSTOMERS.filter((c) => order.indexOf(c.id) < budget).reduce((s, c) => s + gain(c), 0);

  return (
    <div>
      <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-end sm:gap-8">
        <Choice label="Rank customers by" options={RULES} value={rule} onChange={setRule} />
        <Slider label="Messages you can send" value={String(budget)} number={budget} min={1} max={8} onChange={(e) => setBudget(+e.target.value)} />
      </div>
      <p className="mt-6 flex justify-between text-sm text-muted">
        <span>Chance of paying: left alone, then contacted</span>
        <span>Money at stake</span>
      </p>
      <ol className="relative mt-2" style={{ height: ROW * CUSTOMERS.length }}>
        {CUSTOMERS.map((c) => {
          const rank = order.indexOf(c.id);
          const sent = rank < budget;
          const up = c.asked >= c.alone;
          const color = !sent ? "color-mix(in srgb, var(--ink) 35%, transparent)" : up ? "var(--accent)" : "var(--alert)";
          return (
            <li
              key={c.id}
              className="absolute inset-x-0 flex items-center gap-4 transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none"
              style={{ height: ROW, transform: `translateY(${rank * ROW}px)` }}
            >
              <span className="w-4 tabular-nums text-xs" style={{ color }}>
                {c.id}
              </span>
              <span role="img" className="relative h-full flex-1" aria-label={`${Math.round(c.alone * 100)}% alone, ${Math.round(c.asked * 100)}% contacted`}>
                <span className="absolute inset-x-0 top-1/2 h-px bg-ink/12" />
                <span
                  className="absolute top-1/2 h-1.5 -translate-y-1/2 transition-colors duration-500"
                  style={{ left: `${Math.min(c.alone, c.asked) * 100}%`, width: `${Math.abs(c.asked - c.alone) * 100}%`, background: color }}
                />
                <span className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 border-2 bg-paper" style={{ left: `${c.alone * 100}%`, borderColor: color }} />
                <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 transition-colors duration-500" style={{ left: `${c.asked * 100}%`, background: color }} />
              </span>
              <span className="w-16 text-right tabular-nums text-xs" style={{ color: sent ? undefined : "var(--muted)" }}>
                {rupees(c.amount)}
              </span>
            </li>
          );
        })}
      </ol>
      <Verdict>
        {budget} {budget === 1 ? "message brings" : "messages bring"} in <strong className="text-accent">{rupees(total)}</strong> that would not have come in anyway.
      </Verdict>
    </div>
  );
}
