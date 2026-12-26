"use client";

import { useState } from "react";
import { Choice, Verdict } from "./ui";

// Made-up terminals standing in for the portal's cached lookups.
const TERMINALS: Record<number, { name: string; site: string }> = {
  40817: { name: "Ridge Station 2", site: "Leh" },
  40823: { name: "Harbour Office", site: "Kochi" },
  41102: { name: "Survey Vessel", site: "Bay of Bengal" },
  41377: { name: "Field Clinic", site: "Tawang" },
};
const KINDS = [
  { type: "STATE", value: 0, text: "went offline", bad: true },
  { type: "STATE", value: 1, text: "is back online", bad: false },
  { type: "USAGE", value: 80, text: "has used 80% of its monthly data", bad: true },
];
const MODES = ["Raw event", "Enriched alert"] as const;
type Event = { id: number; kind: number };

export default function AlertLab() {
  const [mode, setMode] = useState<(typeof MODES)[number]>(MODES[0]);
  const [events, setEvents] = useState<Event[]>([
    { id: 41102, kind: 2 },
    { id: 40817, kind: 0 },
  ]);
  const send = () =>
    setEvents((old) => {
      const ids = Object.keys(TERMINALS).map(Number);
      return [{ id: ids[(ids.indexOf(old[0].id) + 1 + Math.floor(Math.random() * 3)) % 4], kind: Math.floor(Math.random() * 3) }, ...old].slice(0, 4);
    });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Choice label="Show" options={MODES} value={mode} onChange={setMode} />
        <button type="button" onClick={send} className="btn btn-line">
          Send an event
        </button>
      </div>
      <ul className="mt-5 min-h-[17.5rem] space-y-2" aria-live="polite">
        {events.map((e, i) => {
          const k = KINDS[e.kind];
          const t = TERMINALS[e.id];
          return (
            <li key={events.length - i + "-" + e.id + e.kind} className={`flex min-h-16 items-center border-l-4 bg-ink/5 px-4 py-2 ${i === 0 ? "" : "opacity-75"}`} style={{ borderColor: mode === MODES[0] ? "rgb(246 239 226 / 0.35)" : k.bad ? "var(--alert)" : "var(--accent)" }}>
              {mode === MODES[0] ? (
                <code className="break-all tabular-nums text-xs text-muted">{`{"tid":${e.id},"type":"${k.type}","v":${k.value}}`}</code>
              ) : (
                <span>
                  <strong>{t.name}</strong> {k.text}
                  <span className="block text-sm text-muted">
                    {t.site}, terminal {e.id}
                  </span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <Verdict>{mode === MODES[0] ? "Which terminal is that, and does it matter? The operator has to go and look it up." : "Same event, joined with a cached lookup: a name, a place and what happened."}</Verdict>
    </div>
  );
}
