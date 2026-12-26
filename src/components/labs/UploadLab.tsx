"use client";

import { useState } from "react";
import { Choice, Slider, Verdict } from "./ui";

const ROUTES = ["Through the server", "Straight to storage"] as const;
const PATHS = { "Through the server": "M60 130 L300 40 L540 130", "Straight to storage": "M60 130 L540 130" };
const size = (mb: number) => (mb >= 1000 ? `${(mb / 1000).toFixed(1)} GB` : `${Math.round(mb)} MB`);

export default function UploadLab() {
  const [route, setRoute] = useState<(typeof ROUTES)[number]>(ROUTES[0]);
  const [clip, setClip] = useState(200);
  const [people, setPeople] = useState(50);
  const direct = route === ROUTES[1];
  const dots = 4 + Math.round(people / 14);

  return (
    <div>
      <Choice label="Upload route" options={ROUTES} value={route} onChange={setRoute} />
      <svg viewBox="0 0 600 170" className="mt-5 w-full" role="img" aria-label={direct ? "Video goes from the browser to storage; the server only signs the upload" : "Video passes through the app server on its way to storage"}>
        <path d={PATHS[route]} fill="none" stroke="var(--accent)" strokeOpacity={0.45} strokeWidth={2} />
        {direct && <path d="M60 130 L300 40" fill="none" stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="3 7" />}
        {Array.from({ length: dots }, (_, i) => (
          <rect
            key={`${route}${i}`}
            x={-5}
            y={-5}
            width={10}
            height={10}
            fill="var(--accent)"
            className="upload-dot"
            style={{ offsetPath: `path("${PATHS[route]}")`, animationDelay: `${(-i / dots) * 2.6}s` }}
          />
        ))}
        {(
          [
            [60, 130, "Browser", 158],
            [300, 40, "App server", 14],
            [540, 130, "Storage", 158],
          ] as const
        ).map(([x, y, label, ty]) => {
          const hot = label === "App server" && !direct;
          return (
            <g key={label}>
              <rect x={x - 16} y={y - 16} width={32} height={32} fill="var(--paper)" stroke={hot ? "var(--alert)" : "var(--ink)"} strokeWidth={2} />
              <text x={x} y={ty} textAnchor="middle" fontSize={15} fill="var(--ink)">
                {label}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <Slider label="Clip size" value={size(clip)} number={clip} min={20} max={2000} step={20} onChange={(e) => setClip(+e.target.value)} />
        <Slider label="People uploading" value={String(people)} number={people} min={1} max={200} onChange={(e) => setPeople(+e.target.value)} />
      </div>
      <Verdict>
        {direct ? (
          <>
            The app server signs {people === 1 ? "one request" : `${people} requests`} and carries <strong className="text-accent">no video at all</strong>.
          </>
        ) : (
          <>
            The app server carries <strong className="text-[var(--alert)]">{size(clip * people * 2)}</strong>: every byte in, then out again.
          </>
        )}
      </Verdict>
    </div>
  );
}
