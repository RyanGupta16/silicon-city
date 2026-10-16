// Scroll stations: every HTML section with `data-station` is a camera stop.
// A section is "at" its station when its centre crosses the viewport centre; `index` is the last section
// whose centre has passed it and `frac` is how far we are toward the next one.

export type StationState = { keys: string[]; index: number; frac: number };

export function readStations(): StationState {
  const els = Array.from(document.querySelectorAll<HTMLElement>("[data-station]"));
  const keys = els.map((e) => e.dataset.station!);
  if (els.length < 2) return { keys, index: 0, frac: 0 };
  const playhead = window.innerHeight * 0.5;
  const tops = els.map((e) => {
    const r = e.getBoundingClientRect();
    return r.top + r.height / 2;
  });

  let index = 0;
  for (let i = 0; i < tops.length; i++) if (tops[i] <= playhead) index = i;
  if (index >= els.length - 1) return { keys, index: els.length - 1, frac: 0 };

  const span = tops[index + 1] - tops[index];
  const frac = Math.min(1, Math.max(0, (playhead - tops[index]) / span));
  return { keys, index, frac: tops[0] > playhead ? 0 : frac };
}

// Written by the camera rig every frame; read by the HUD, the lid and the die shaders.
// `focus[i]` is how much district i is in the spotlight (0..1); `labels` holds each district label's
// projected screen position (x px, y px, on-screen flag).
export const rigState = {
  key: "package",
  x: 0,
  z: 0,
  progress: 0,
  lift: 0,
  focus: new Float32Array(7),
  labels: new Float32Array(7 * 3),
};

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
