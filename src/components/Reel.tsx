"use client";

import { Children, useEffect, useRef, type CSSProperties, type ReactNode } from "react";

// A stretch of the page where the copy stands still and the camera moves. Each panel hands over to the next along a
// line that your scroll draws up the screen: the old copy stays above it, the new one is already below, so there is
// never a blank moment, and scrolling back runs it in reverse. Every panel's stop is also an anchor and a camera
// position (src/scene/CameraRig.tsx).

type ReelStop = { id: string; hue?: string };
const WIPE = 0.3; // share of a stop's scroll spent on the handover
const DRIFT = 56; // how far the copy itself moves with it, in pixels

export default function Reel({ stops, height, children, before, after }: { stops: ReelStop[]; height: string; children: ReactNode; before?: string; after?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const panels = Children.toArray(children);

  useEffect(() => {
    const el = root.current!;
    const frame = el.firstElementChild as HTMLElement;
    const items = Array.from(frame.querySelectorAll<HTMLElement>(":scope > .reel-panel"));
    const rail = frame.querySelectorAll<HTMLElement>("[data-fill]");
    const line = frame.querySelector<HTMLElement>(".reel-line")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let top = 0;
    let span = 1;
    let last = -1;
    const measure = () => {
      top = el.getBoundingClientRect().top + scrollY;
      span = (el.offsetHeight || 1) / items.length;
      last = -1;
    };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const y = scrollY;
      if (y === last) return;
      last = y;
      const at = (y + innerHeight / 2 - top) / span;
      if (at < -1 || at > items.length + 1) return;
      const h = frame.offsetHeight;
      let edge = 0;
      let glow = 0;
      items.forEach((item, i) => {
        // `came` runs 0 to 1 as this panel arrives, `went` as the next one takes over
        const wipe = (b: number) => {
          const k = Math.min(1, Math.max(0, (at - b) / WIPE + 0.5));
          return still ? Math.round(k) : k * k * (3 - 2 * k);
        };
        const came = i === 0 ? 1 : wipe(i);
        const went = i === items.length - 1 ? 0 : wipe(i + 1);
        const on = came > 0 && went < 1;
        // out of sight, but still there for the Tab key and for screen readers
        item.style.opacity = on ? "1" : "0";
        item.toggleAttribute("data-off", came <= 0.5 || went >= 0.5);
        if (!on) return;
        // the cut is measured in the panel's own, moving frame, so both copies meet exactly at the line
        item.style.clipPath = came < 1 ? `inset(${(1 - came) * (h - DRIFT)}px -100vw 0 -100vw)` : went > 0 ? `inset(0 -100vw ${went * (h - DRIFT)}px -100vw)` : "none";
        item.style.transform = came < 1 ? `translateY(${(1 - came) * DRIFT}px)` : went > 0 ? `translateY(${went * -DRIFT}px)` : "none";
        if (came < 1) {
          edge = (1 - came) * h;
          glow = Math.sin(came * Math.PI);
          line.style.background = stops[i].hue ?? "var(--ink)";
        }
      });
      line.style.transform = `translateY(${edge}px)`;
      line.style.opacity = String(still ? 0 : Math.min(1, glow * 1.6));
      rail.forEach((x, i) => (x.style.transform = `scaleX(${Math.min(1, Math.max(0, at - i))})`));
    };
    // tabbing into a panel that isn't on show brings it on
    const focus = (e: FocusEvent) => {
      const i = items.findIndex((x) => x.contains(e.target as Node));
      const at = (scrollY + innerHeight / 2 - top) / span;
      if (i >= 0 && Math.floor(at) !== i) scrollTo({ top: top + span * (i + 0.5) - innerHeight / 2 });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(document.body);
    frame.addEventListener("focusin", focus);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      frame.removeEventListener("focusin", focus);
    };
  }, [stops]);

  return (
    <div ref={root} className="reel relative">
      <div className="reel-frame sticky top-0 -mx-(--gutter) h-svh overflow-x-clip px-(--gutter)">
        {panels.map((p, i) => (
          <div key={stops[i].id} data-off={i ? "" : undefined} className="reel-panel absolute inset-x-(--gutter) inset-y-0 flex items-end pb-20 wide:items-center wide:pb-0" style={{ opacity: i ? 0 : 1, "--hue": stops[i].hue } as CSSProperties}>
            {p}
          </div>
        ))}
        <span aria-hidden className="reel-line absolute inset-x-(--gutter) top-0 h-px opacity-0 wide:max-w-[30rem]" />
        {/* with the copy below there's no map, so there's a bar per stop */}
        <ol aria-hidden className="reel-rail absolute inset-x-(--gutter) bottom-6 flex gap-1.5 wide:hidden">
          {stops.map((s) => (
            <li key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-ink/20">
              <span data-fill className="block h-full origin-left" style={{ background: s.hue ?? "var(--ink)", transform: "scaleX(0)" }} />
            </li>
          ))}
        </ol>
      </div>
      <div className="reel-stops -mt-[100svh]">
        {before && <span data-station={before} className="absolute top-0" />}
        {stops.map((s) => (
          <section key={s.id} id={s.id} data-station={s.id} aria-hidden style={{ height, scrollMarginTop: `calc((100svh - ${height}) / 2)` }} />
        ))}
        {after && <span data-station={after} className="absolute bottom-0" />}
      </div>
    </div>
  );
}
