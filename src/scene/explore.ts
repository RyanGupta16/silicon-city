// Explore mode: the page steps aside and the camera is the visitor's. The page and the canvas both read this.
import { rigState } from "./stations";

const listeners = new Set<() => void>();
export const exploring = () => rigState.explore;
export function onExplore(f: () => void) {
  listeners.add(f);
  return () => void listeners.delete(f);
}
export function setExploring(on: boolean) {
  if (rigState.explore === on) return;
  rigState.explore = on;
  document.documentElement.toggleAttribute("data-explore", on);
  listeners.forEach((f) => f());
}

// What the visitor has asked for: the camera's turn, tilt and distance, the point on the ground it circles, and the hour.
export const free = { turn: 0, tilt: 0.6, distance: 30, x: 0, z: 0, night: 0.92 };
type Free = typeof free;
type Point = { x: number; z: number } | null;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export function setFree(next: Partial<Free>) {
  Object.assign(free, next);
  free.distance = clamp(free.distance, 5, innerWidth < innerHeight ? 115 : 62);
  free.tilt = clamp(free.tilt, Math.asin(1.3 / free.distance), 1.45); // never down among the buildings
  free.x = clamp(free.x, -11, 11);
  free.z = clamp(free.z, -11, 11);
}
export const goTo = (x: number, z: number) => setFree({ x, z, distance: Math.min(free.distance, 13) });

const turn = (dx: number, dy: number) => setFree({ turn: free.turn + dx, tilt: free.tilt + dy });
// In towards whatever is under the pointer; out towards the whole chip.
function zoom(by: number, at: Point) {
  const before = free.distance;
  setFree({ distance: before * by });
  const k = by < 1 ? 1 - free.distance / before : 1 - before / free.distance;
  const to = by < 1 ? (at ?? free) : { x: 0, z: 0 };
  setFree({ x: free.x + (to.x - free.x) * k, z: free.z + (to.z - free.z) * k });
}
// Slide the ground along with the pointer.
function pan(dx: number, dy: number) {
  const k = (0.61 * free.distance) / innerHeight;
  const [c, s] = [Math.cos(free.turn), Math.sin(free.turn)];
  const away = (dy * k) / Math.max(0.35, Math.sin(free.tilt));
  setFree({ x: free.x - s * dx * k - c * away, z: free.z + c * dx * k - s * away });
}

const KEYS: Record<string, () => void> = {
  ArrowLeft: () => turn(-0.16, 0),
  ArrowRight: () => turn(0.16, 0),
  ArrowUp: () => turn(0, 0.1),
  ArrowDown: () => turn(0, -0.1),
  "+": () => zoom(0.86, null),
  "=": () => zoom(0.86, null),
  "-": () => zoom(1.16, null),
  Escape: () => setExploring(false),
};

// How far the pointer has travelled since it went down. A turn of the city that ends where it began isn't a click.
let travel = 0;
export const travelled = () => travel;

// Drag to turn, scroll or pinch to zoom, two fingers or the right button to slide; arrows and +/- on a keyboard.
// `under` finds the point on the ground beneath a point on the screen.
export function listen(el: HTMLElement, under: (x: number, y: number) => Point) {
  const down = new Map<number, { x: number; y: number }>();
  const grip = () => {
    const [a, b] = [...down.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, r: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
  };
  const on = new AbortController();
  const opt = { signal: on.signal };
  el.addEventListener("pointerdown", (e) => {
    if (!down.size) travel = 0;
    down.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }, opt);
  addEventListener("pointermove", (e) => {
    const p = down.get(e.pointerId);
    if (!p) return;
    if (e.pointerType === "mouse" && !e.buttons) return void down.delete(e.pointerId); // let go of outside the window
    const was = down.size === 2 ? grip() : null;
    const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
    Object.assign(p, { x: e.clientX, y: e.clientY });
    travel += Math.hypot(dx, dy);
    if (was) {
      const now = grip();
      pan(now.x - was.x, now.y - was.y);
      zoom(was.r / now.r, under(now.x, now.y));
    } else if (e.buttons === 2 || e.shiftKey) pan(dx, dy);
    else turn(dx * 0.005, dy * 0.004);
  }, opt);
  for (const type of ["pointerup", "pointercancel"] as const) addEventListener(type, (e) => void down.delete(e.pointerId), opt);
  el.addEventListener("contextmenu", (e) => e.preventDefault(), opt);
  el.addEventListener("wheel", (e) => {
    e.preventDefault();
    zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0016), under(e.clientX, e.clientY));
  }, { ...opt, passive: false });
  addEventListener("keydown", (e) => {
    // the browser's own shortcuts (zoom, back) and an open search come first
    if (!KEYS[e.key] || e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
    if (e.key !== "Escape" && e.target instanceof HTMLInputElement) return;
    e.preventDefault();
    KEYS[e.key]();
  }, opt);
  return () => {
    on.abort();
    travel = 0;
  };
}
