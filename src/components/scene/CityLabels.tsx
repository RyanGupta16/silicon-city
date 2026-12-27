"use client";

import { useEffect, useRef } from "react";
import { FILES, SITE } from "@/scene/plan";
import { HUES } from "@/content/hues";
import { projects } from "@/content/projects";
import { rigState } from "@/scene/stations";

// Lettering that floats over the picture: a name over every district in the aerial view, and a tag on the building or
// project object you point at. On the map the district picked out says what it is, and the other names step back to a dot.
const NAMES = [...projects.map((p) => p.title), "This website"];
const LINES = [...projects.map((p) => p.tagline), "The processor itself, with the same city inside."];
const HEADER = 84; // px, what the navigation takes at the top
const LANGUAGE = ["TypeScript or JavaScript", "Python", "SQL", "CSS", "HTML, shell or similar"];
const WORDS = (file: number) => {
  const f = FILES[file];
  const language = f.name ? ({ ts: "TypeScript", tsx: "TypeScript", mts: "TypeScript", js: "JavaScript", mjs: "JavaScript", jsx: "JavaScript", html: "HTML", sh: "shell", swift: "Swift" }[f.name.split(".").pop()!] ?? LANGUAGE[f.kind]) : LANGUAGE[f.kind];
  return [f.name ?? "Private file", `${f.lines.toLocaleString("en")} lines of ${language}`, NAMES[f.district], HUES[f.district]];
};
const OBJECT = (i: number) => (i < SITE ? [NAMES[i], projects[i].kind, "Open the case study", HUES[i]] : [NAMES[i], "The chip, with the same city inside", "See how it's made", HUES[i]]);

export default function CityLabels() {
  const root = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const names = Array.from(root.current!.children) as HTMLElement[];
    const cards = names.map((n) => n.lastElementChild as HTMLElement);
    const el = tag.current!;
    const [name, size, place, dot] = ["name", "size", "place", "dot"].map((k) => el.querySelector<HTMLElement>(`[data-${k}]`)!);
    let raf = 0;
    let shown = "";
    let unit = 1; // the page's type is larger on large monitors
    const measure = () => {
      unit = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
    };
    measure();
    addEventListener("resize", measure);
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const { labels, marks, lit } = rigState;
      root.current!.style.opacity = String(labels);
      root.current!.style.visibility = labels > 0.01 ? "visible" : "hidden";
      if (labels > 0.01)
        names.forEach((n, i) => {
          n.style.transform = `translate(${marks[i * 2].toFixed(1)}px, ${marks[i * 2 + 1].toFixed(1)}px)`;
          const on = i === lit;
          n.dataset.flip = String(marks[i * 2] > innerWidth - (on ? cards[i].offsetWidth + 28 : 170 * unit)); // a flag near the edge flies the other way
          n.dataset.state = lit < 0 ? "" : on ? "on" : "off";
          // an open one stays clear of the navigation, whatever its height
          if (on) cards[i].style.transform = `translateY(${Math.max(0, HEADER + cards[i].offsetHeight + 44 - marks[i * 2 + 1]).toFixed(1)}px)`;
        });
      const { file, object, tag: at } = rigState;
      const on = file >= 0 || (object >= 0 && lit < 0); // on the map an object's own card speaks for it
      if (`${object} ${file} ${on}` !== shown) {
        shown = `${object} ${file} ${on}`;
        el.dataset.on = String(on);
        if (on) [name.textContent, size.textContent, place.textContent, dot.style.background] = object >= 0 ? OBJECT(object) : WORDS(file);
      }
      // it stands on the roof, and stays inside the window
      const half = on ? el.lastElementChild!.clientWidth / 2 + 14 : 0;
      if (on) el.style.transform = `translate(${Math.min(innerWidth - half, Math.max(half, at.x)).toFixed(1)}px, ${Math.min(innerHeight - 24, Math.max(150, at.y)).toFixed(1)}px)`;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", measure);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[6] overflow-hidden">
      <div ref={root} className="city-names invisible">
        {NAMES.map((n, i) => (
          <div key={n} className="city-name group absolute left-0 top-0" style={{ "--hue": HUES[i] } as React.CSSProperties}>
            <span className="absolute bottom-0 left-0 h-11 w-px bg-gradient-to-t from-ink/0 to-ink/60" />
            <span className="flag absolute bottom-11 left-0 flex -translate-x-3 items-center gap-2 whitespace-nowrap rounded-[4px] px-2.5 py-1.5 text-[0.8125rem] font-medium leading-none group-data-[flip=true]:-translate-x-[calc(100%-0.75rem)]">
              <span className="dot size-2 rounded-[2px] bg-(--hue)" />
              <span>{n}</span>
            </span>
            <span className="card glass absolute bottom-11 left-0 w-[17rem] -translate-x-3 rounded-[6px] px-4 py-3.5 group-data-[flip=true]:-translate-x-[calc(100%-0.75rem)]">
              <span className="flex items-center gap-2.5 font-medium">
                <span className="size-2.5 rounded-[2px] bg-(--hue)" />
                {n}
              </span>
              <span className="mt-1.5 block text-pretty text-sm leading-snug text-muted">{LINES[i]}</span>
            </span>
          </div>
        ))}
      </div>
      <div ref={tag} data-on="false" className="building-tag absolute left-0 top-0">
        <span className="absolute bottom-0 left-0 h-6 w-px bg-ink/70" />
        <div className="absolute bottom-6 left-0 w-max max-w-[17rem] -translate-x-1/2 glass rounded-[5px] px-3.5 py-2.5 text-sm">
          <span data-name className="block truncate font-medium" />
          <span data-size className="block text-muted" />
          <span className="mt-1 flex items-center gap-2 text-muted">
            <span data-dot className="size-2 rounded-[1px]" />
            <span data-place />
          </span>
        </div>
      </div>
    </div>
  );
}
