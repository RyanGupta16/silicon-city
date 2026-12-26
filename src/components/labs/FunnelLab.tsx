"use client";

import { useEffect, useRef, useState } from "react";
import { mulberry32 } from "@/scene/plan";
import { Choice, Verdict } from "./ui";

// JobPilot's real totals (25 October to 22 December 2026), one dot per posting.
const STEPS = ["Found", "Scored", "Kept"] as const;
const COUNT = { Found: 1804, Scored: 1438, Kept: 260 };
const TEXT = {
  Found: "1,804 postings came in from the job boards.",
  Scored: "1,438 were scored from 0 to 100, after checks for scams, duplicates and dead postings.",
  Kept: "260 scored 60 or more, the lowest fit JobPilot would consider. It skipped the rest.",
};
// a seeded shuffle: which dots survive each step
const rank = (() => {
  const rng = mulberry32(11);
  const order = Array.from({ length: COUNT.Found }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const r = new Uint16Array(order.length);
  order.forEach((dot, k) => (r[dot] = k));
  return r;
})();

export default function FunnelLab() {
  const [step, setStep] = useState<(typeof STEPS)[number]>("Found");
  const canvas = useRef<HTMLCanvasElement>(null);
  const level = useRef(new Float32Array(COUNT.Found));

  useEffect(() => {
    const c = canvas.current!;
    const g = c.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const color = getComputedStyle(c).getPropertyValue(step === "Kept" ? "--accent" : "--ink").trim();
    let raf = 0;
    let start = 0;
    const draw = (now: number) => {
      start ||= now;
      const w = c.clientWidth;
      const pitch = Math.sqrt((w * w * 0.42) / COUNT.Found);
      const cols = Math.floor(w / pitch);
      const h = Math.ceil(COUNT.Found / cols) * pitch;
      const dpr = Math.min(devicePixelRatio, 2);
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      g.fillStyle = color;
      const alive = COUNT[step];
      const wave = still ? 9 : (now - start) / 700;
      let moving = false;
      for (let i = 0; i < COUNT.Found; i++) {
        const goal = rank[i] < alive ? 1 : 0;
        const x = i % cols;
        const y = Math.floor(i / cols);
        if (wave > x / cols) level.current[i] += (goal - level.current[i]) * (still ? 1 : 0.16);
        const v = level.current[i];
        if (Math.abs(goal - v) > 0.01) moving = true;
        const big = step === "Kept" && goal ? 1.7 : 1;
        const r = pitch * (0.13 + 0.2 * v * big);
        g.globalAlpha = 0.16 + 0.84 * v;
        g.fillRect(x * pitch + pitch / 2 - r, y * pitch + pitch / 2 - r, r * 2, r * 2);
      }
      if (moving) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    const redraw = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    };
    addEventListener("resize", redraw);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", redraw);
    };
  }, [step]);

  return (
    <div>
      <Choice label="Pipeline step" options={STEPS} value={step} onChange={setStep} />
      <canvas ref={canvas} className="mt-6 block w-full" style={{ aspectRatio: "1 / 0.43" }} role="img" aria-label={TEXT[step]} />
      <Verdict>{TEXT[step]}</Verdict>
    </div>
  );
}
