"use client";

import { useState } from "react";
import { Verdict } from "./ui";

const STOP = new Set(
  "a an and are as at be by can do for from get has have if in into is it its of on or our that the their them they this to us we what who will with work working you your years year experience strong good ability able using use used build building built team teams role job join looking knowledge skills plus etc new more".split(" "),
);
const words = (s: string) => (s.toLowerCase().match(/[a-z][a-z0-9+#.]*[a-z0-9+#]|c\b/g) ?? []).filter((w) => !STOP.has(w) && w.length > 1);
const stem = (w: string) => w.replace(/(ing|ed|es|s)$/, "");

export default function KeywordLab() {
  const [resume, setResume] = useState("Built a React dashboard with REST APIs and a PostgreSQL database. Deployed it with Docker.");
  const [job, setJob] = useState("Frontend engineer with React and TypeScript. You will design REST APIs, write tests, and deploy with Docker and Kubernetes.");

  const have = new Set(words(resume).map(stem));
  const wanted = [...new Map(words(job).map((w) => [stem(w), w])).entries()];
  const missing = wanted.filter(([s]) => !have.has(s)).length;

  return (
    <div>
      <div className="grid gap-5 sm:grid-cols-2">
        {(
          [
            ["Your résumé", resume, setResume],
            ["The job description", job, setJob],
          ] as const
        ).map(([label, value, set]) => (
          <label key={label} className="block text-sm">
            {label}
            <textarea value={value} onChange={(e) => set(e.target.value)} rows={6} data-lenis-prevent className="mt-2 w-full resize-y border border-ink/25 bg-paper p-3 text-base leading-relaxed" />
          </label>
        ))}
      </div>
      <ul className="mt-5 flex flex-wrap gap-2" aria-label="Words in the job description">
        {wanted.map(([s, w]) => (
          <li key={s} className={`px-2.5 py-1 text-sm ${have.has(s) ? "bg-ink text-paper" : "border border-dashed border-ink/45"}`}>
            {w}
          </li>
        ))}
      </ul>
      <Verdict>
        {wanted.length === 0
          ? "Paste a job description to compare."
          : missing === 0
            ? "Every key word is covered."
            : `Your résumé covers ${wanted.length - missing} of ${wanted.length} key words. The outlined ones are missing.`}
      </Verdict>
    </div>
  );
}
