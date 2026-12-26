import { HUES } from "@/content/hues";
import { CURVES, FIELDS, FUNNEL, PASS, QINI, SCORES, STORY } from "@/content/results";
import { drawPlan, type Plan } from "./plan";
import { rigState } from "./stations";

// What the displays show, drawn on canvas. Every view is laid out like one slide: a sentence that says what it shows,
// the exhibit, and a line on what was measured. Each project has two. The first is a result, and fills in as the object
// in front of it is assembled (`t`, 0 to 1). Stay, and the second explains how the project works (`t` counts its
// seconds on show). `s` is a running clock in seconds. Where a view uses sample data or is only a sketch, it says so.

export const SIZE = { width: 1280, height: 720 }; // of the canvas, in pixels
const UNITS = { wide: 1280, tight: 880 }; // how much fits across: on a phone everything is drawn larger
const INK = "#f6efe2";
const DIM = "#bdb9b1";
const GROUND = "#16181b";
const ALERT = "#ff8f78";
const DARK = "#1b1c1f";
const ink = (a: number) => `rgb(246 239 226 / ${a})`;
const [SOFT, FAINT, LINE] = [ink(0.46), ink(0.2), ink(0.13)];

type G = CanvasRenderingContext2D;
type Frame = { g: G; w: number; h: number; m: number; tight: boolean; hue: string; t: number; s: number; view: number; held: number };
type Box = { x: number; y: number; w: number; h: number };
type View = (f: Frame) => void;

const TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const rand = (n: number) => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1;
const thousands = (n: number) => Math.round(n).toLocaleString("en");

let family = "sans-serif";
type Style = { size?: number; color?: string; weight?: number; align?: CanvasTextAlign };
function font(g: G, size: number, weight: number) {
  g.font = `${weight} ${size}px ${family}`;
  g.letterSpacing = size > 46 ? `${-size * 0.022}px` : "0px";
}
function text(g: G, str: string, x: number, y: number, { size = 30, color = INK, weight = 450, align = "left" }: Style = {}) {
  font(g, size, weight);
  g.textAlign = align;
  g.fillStyle = color;
  g.fillText(str, x, y);
  return g.measureText(str).width;
}
function wrapped(g: G, str: string, max: number, size: number, weight: number) {
  font(g, size, weight);
  const rows = [""];
  for (const word of str.split(" ")) {
    const longer = rows[rows.length - 1] ? `${rows[rows.length - 1]} ${word}` : word;
    if (g.measureText(longer).width > max && rows[rows.length - 1]) rows.push(word);
    else rows[rows.length - 1] = longer;
  }
  return rows;
}
function fill(g: G, x: number, y: number, w: number, h: number, r: number | number[], color: string) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, Math.max(w, 0), Math.max(h, 0), r);
  g.fill();
}
function edge(g: G, x: number, y: number, w: number, h: number, r: number, color: string, line = 3) {
  g.strokeStyle = color;
  g.lineWidth = line;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.stroke();
}
function dot(g: G, x: number, y: number, r: number, color: string) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}
function path(g: G, points: number[][], color: string, line = 3, dash: number[] = []) {
  g.strokeStyle = color;
  g.lineWidth = line;
  g.lineJoin = g.lineCap = "round";
  g.setLineDash(dash);
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
  g.setLineDash([]);
}

// The heading, the note and which of the two views this is. Returns the room left for the exhibit. Both lines come in
// two lengths, for a wide screen and for a phone.
function slide(f: Frame, heading: [string, string], note: [string, string]): Box {
  const { g, w, h, m } = f;
  const size = f.tight ? 46 : 50;
  text(g, heading[+f.tight], m - 2, m + size * 0.76, { size, weight: 560 });
  range(2).forEach((i) => {
    const x = w - m - 88 + i * 48;
    fill(g, x, m + size * 0.36, 40, 5, 2.5, FAINT);
    fill(g, x, m + size * 0.36, 40 * (i < f.view ? 1 : i > f.view ? 0 : f.held), 5, 2.5, DIM);
  });
  text(g, note[+f.tight], m, h - m + 10, { size: 28, color: DIM, weight: 420 });
  const top = m + size * 0.76 + 36;
  return { x: m, y: top, w: w - m * 2, h: h - m - 46 - top };
}
// Running text with the marked words picked out. Returns nothing: it wraps inside `max`.
function marked(g: G, str: string, x0: number, y0: number, max: number, size: number, hue: string, on: (nth: number, word: string) => boolean) {
  let [x, y, n] = [x0, y0, 0];
  for (const w of str.split(" ")) {
    const match = w[0] === "*";
    const word = match ? w.slice(1) : w;
    font(g, size, 450);
    const long = g.measureText(word).width;
    if (x + long > x0 + max) [x, y] = [x0, y + size * 1.48];
    const lit = match && on(n, word);
    if (match) n++;
    if (lit) fill(g, x - 5, y - size * 0.92, long + 10, size * 1.26, 5, hue);
    text(g, word, x, y, { size, color: lit ? DARK : INK });
    x += long + size * 0.35;
  }
}

// ---- Results.

const recoverops: View = (f) => {
  const { g, t, hue } = f;
  const b = slide(f, ["Causal models beat hand-set segments", "Causal models beat segments"], ["Qini score on a 20,000-row holdout. Higher is better.", "Qini score on a 20,000-row holdout. Higher is better."]);
  const label = 228;
  const row = b.h / QINI.length;
  const k = (b.w - label - 100) / QINI[0][1];
  QINI.forEach(([name, v], i) => {
    const y = b.y + row * (i + 0.5);
    const long = v * k * smooth(t * 1.9 - i * 0.2);
    text(g, name, b.x, y + 10, { color: i ? DIM : INK, weight: i ? 430 : 560 });
    fill(g, b.x + label, y - 13, long, 26, [0, 4, 4, 0], i === 0 ? hue : i < 4 ? SOFT : FAINT);
    if (long > 60) text(g, v.toFixed(3), b.x + label + long + 16, y + 10, { color: i ? DIM : INK, weight: i ? 430 : 560 });
  });
  path(g, [[b.x + label - 1, b.y], [b.x + label - 1, b.y + b.h]], FAINT, 2);
};

const vigileai: View = (f) => {
  const { g, t, s, hue } = f;
  const { right, all } = FIELDS;
  const b = slide(f, [`${right} of ${all} fields extracted correctly`, `${right} of ${all} fields correct`], ["20 synthetic reports, lowest of three runs. Its misses were blanks, never invented values.", "20 synthetic reports, lowest of three runs."]);
  // as many columns as make the cells squarest
  const cols = [28, 35, 40, 56].reduce((a, c) => (Math.abs(b.w / c - b.h / (all / c)) < Math.abs(b.w / a - b.h / (all / a)) ? c : a));
  const cell = Math.min(b.w / cols, b.h / (all / cols));
  const across = Math.min(b.w / cols, cell * 1.2);
  const sweep = ((s * 0.22) % 1.5) * cols;
  range(all).forEach((i) => {
    const [c, r] = [i % cols, Math.floor(i / cols)];
    const [x, y] = [b.x + (c + 0.5) * across, b.y + (r + 0.5) * cell + 4];
    if (t * 1.1 * all < i) return dot(g, x, y, cell * 0.12, FAINT);
    if (i >= right) return edge(g, x - cell * 0.3, y - cell * 0.3, cell * 0.6, cell * 0.6, cell * 0.3, ALERT, 4);
    g.globalAlpha = 0.74 + 0.26 * Math.exp(-((c - sweep) ** 2) * 0.12);
    dot(g, x, y, cell * 0.34, hue);
    g.globalAlpha = 1;
  });
};

const echo: View = (f) => {
  const { g, t, hue } = f;
  const b = slide(f, ["The GRU leads from the first epoch", "The GRU leads all the way"], ["Perplexity on unseen stories after each epoch, seed 42. Lower is better.", "Perplexity after each epoch. Lower is better."]);
  const [x0, x1, y0, y1] = [b.x + 48, b.x + b.w - 190, b.y + 8, b.y + b.h - 44];
  const X = (e: number) => x0 + ((x1 - x0) * e) / 7;
  const Y = (v: number) => y1 - ((v - 10) / 32) * (y1 - y0);
  for (const v of [10, 20, 30, 40]) {
    path(g, [[x0, Y(v)], [x1, Y(v)]], LINE, 2);
    text(g, String(v), x0 - 14, Y(v) + 9, { size: 26, color: DIM, align: "right" });
  }
  range(8).forEach((e) => text(g, String(e + 1), X(e), y1 + 38, { size: 26, color: DIM, align: "center" }));
  const seen = 7 * smooth(t * 1.25);
  CURVES.forEach(([name, v]) => {
    const best = name === "GRU";
    const points = v.slice(0, Math.floor(seen) + 1).map((y, e) => [X(e), Y(y)]);
    const e = Math.floor(seen);
    if (e < 7) points.push([X(seen), Y(v[e] + (v[e + 1] - v[e]) * (seen - e))]);
    path(g, points, best ? hue : name === "LSTM" ? ink(0.62) : ink(0.36), best ? 7 : 4);
    const [x, y] = points[points.length - 1];
    dot(g, x, y, 12, GROUND);
    dot(g, x, y, best ? 9 : 7, best ? hue : name === "LSTM" ? ink(0.8) : ink(0.55));
  });
  g.globalAlpha = clamp(t * 6 - 5);
  text(g, "RNN, BiRNN", x1 + 24, Y(23.6) + 10, { color: DIM });
  text(g, "LSTM", x1 + 24, Y(16.9) - 2, { color: DIM });
  text(g, "GRU", x1 + 24, Y(15.8) + 23, { weight: 600 });
  g.globalAlpha = 1;
};

const mark: View = (f) => {
  const { g, t, hue } = f;
  const { found, scored, passed } = FUNNEL;
  const b = slide(f, [`${passed} of ${thousands(scored)} roles reached the bar`, `${passed} of ${thousands(scored)} made the bar`], [`${thousands(found)} roles found, ${thousands(scored)} scored by Claude, 25 October to 22 December 2026.`, "Claude's match scores, October to December 2026."]);
  const [y0, y1, w] = [b.y + 40, b.y + b.h - 42, b.w / SCORES.length];
  SCORES.forEach((n, i) => {
    const tall = ((y1 - y0) * n * smooth(t * 1.8 - i * 0.035)) / 150;
    fill(g, b.x + i * w + 3, y1 - tall, w - 6, tall, [4, 4, 0, 0], i * 5 >= PASS ? hue : ink(0.34));
  });
  path(g, [[b.x, y1], [b.x + b.w, y1]], FAINT, 2);
  range(6).forEach((i) => text(g, String(i * 20), b.x + (b.w * i) / 5, y1 + 38, { size: 26, color: DIM, align: i === 0 ? "left" : i === 5 ? "right" : "center" }));
  const x = b.x + (b.w * PASS) / 100;
  path(g, [[x, b.y + 4], [x, y1]], DIM, 3, [10, 9]);
  text(g, `The bar, ${PASS}`, x + 18, b.y + 26, { weight: 560 });
};

// Small line drawings for the diagrams, about a unit square around the origin.
const ICONS = {
  browser: [[-1, -0.7, 2, 1.4, 0.16], [-1, -0.34, 2, 0, 0]],
  store: [[-0.8, -0.72, 1.6, 0.42, 0.2], [-0.8, -0.21, 1.6, 0.42, 0.2], [-0.8, 0.3, 1.6, 0.42, 0.2]],
  server: [[-0.62, -0.8, 1.24, 1.6, 0.14], [-0.3, -0.4, 0.6, 0, 0], [-0.3, 0, 0.6, 0, 0]],
  player: [[-1, -0.7, 2, 1.4, 0.16]],
};
function icon(g: G, kind: keyof typeof ICONS, x: number, y: number, k: number, color: string) {
  for (const [a, b, w, h, r] of ICONS[kind]) edge(g, x + a * k, y + b * k, w * k, h * k, r * k, color, 4);
  if (kind !== "player") return;
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x - 0.22 * k, y - 0.32 * k);
  g.lineTo(x + 0.36 * k, y);
  g.lineTo(x - 0.22 * k, y + 0.32 * k);
  g.fill();
}

const nexus: View = (f) => {
  const { g, t, s, hue, tight } = f;
  const b = slide(f, ["Video never touches the app server", "Video skips the app server"], ["33 pages over 24 tables, with row-level security on every table.", "33 pages, 24 tables, row-level security on all."]);
  const y = b.y + b.h * 0.64;
  const X = [0.1, 0.5, 0.9].map((k) => b.x + b.w * k);
  const node = (x: number, at: number, kind: keyof typeof ICONS, name: string, color: string) => {
    icon(g, kind, x, at, 44, color);
    text(g, name, x, at + 82, { align: "center", weight: 520, color: color === SOFT ? DIM : INK });
  };
  const side = [b.x + b.w * 0.3, b.y + 46];
  // the server only signs the permission slip
  path(g, [[X[0], y - 52], [X[0], side[1]], [side[0] - 46, side[1]]], SOFT, 3, [4, 11]);
  icon(g, "server", side[0], side[1], 44, SOFT);
  text(g, "App server", side[0] + 48, side[1] - 4, { color: DIM });
  text(g, "signs a link", side[0] + 48, side[1] + 32, { color: DIM });
  ["Upload", "HLS, in pieces"].forEach((name, i) => {
    const [a, c] = [X[i] + 66, X[i + 1] - 62];
    fill(g, a, y - 2, (c - a) * smooth(t * 2 - i * 0.7), 4, 2, FAINT);
    range(tight ? 4 : 6).forEach((j) => {
      const k = (s * 0.16 + j / (tight ? 4 : 6)) % 1;
      if (k > smooth(t * 2 - i * 0.7)) return;
      g.globalAlpha = clamp(k * 8) * clamp((1 - k) * 8);
      fill(g, a + (c - a - 34) * k, y - 15, 34, 30, 5, hue);
      g.globalAlpha = 1;
    });
    if (!tight) text(g, name, (a + c) / 2, y + 82, { color: DIM, align: "center", size: 28 });
  });
  node(X[0], y, "browser", "Browser", INK);
  node(X[1], y, "store", "R2 storage", hue);
  node(X[2], y, "player", "Viewers", INK);
};

// Land, 4.5 degrees to a dot, from 77 north to 54 south: 80 bits a row.
const LAND = "00000e7ff00000000000 0001821fe000087fe000 1ffcf88f800f0fffffff 0ffff0c60037ffffffff 0c7fe1c00077ffffffd0 001fffe0032ffffffc10 000fffe000fffffffe00 000fffc000feeffffc00 000fff00039feffff800 0007fe0002c3ffffea00 0003fc0003e0ffffe000 0001c00007ffefffe000 0000c00007ff79ffc000 000060000ffff8e70000 00000c000fffe0c30000 000005c007ffe0011000 000001f0023fe0020000 000003f8003fc000c000 000003fe003f80002300 000003ff001f80008180 000001ff001f80000500 000000fe001f20001f80 000000fe001f20007f80 000000f8000e00007fc0 000000f8000e00003fc0 000000e0000000000180 000000c0000000000000 00000180000000000004 00000180000000000000 00000080000000000000".split(" ");
// sample sites as [column, row]
const SITES = [[13, 7], [19, 9], [24, 17], [27, 20], [38, 5], [41, 7], [44, 13], [42, 18], [45, 22], [50, 9], [57, 11], [57, 13], [62, 8], [66, 10], [70, 20], [72, 22]];
const FEED = [
  ["Site 12", "Went offline", true],
  ["Site 31", "Usage at 80%", false],
  ["Site 07", "Back online", false],
  ["Site 24", "Usage at 80%", false],
  ["Site 18", "Went offline", true],
  ["Site 12", "Back online", false],
] as const;

const hughes: View = (f) => {
  const { g, t, s, hue, tight } = f;
  const b = slide(f, ["Every terminal in one place", "Every terminal in one place"], ["Sample data. The portal itself is private to Hughes and its customers.", "Sample data. The portal itself is private."]);
  const list = tight ? 250 : 350;
  const cell = Math.min((b.w - list - 44) / 80, (b.h - 66) / 30);
  const at = Math.floor(s / 3.2);
  const fresh = (s / 3.2) % 1;
  LAND.forEach((row, r) =>
    range(80).forEach((c) => {
      if ((parseInt(row[c >> 2], 16) >> (3 - (c & 3))) & 1) fill(g, b.x + c * cell, b.y + 6 + r * cell, cell * 0.52, cell * 0.52, cell * 0.26, ink(0.24));
    }),
  );
  SITES.forEach(([c, r], i) => {
    if (t * 1.5 * SITES.length < i) return;
    const [x, y] = [b.x + c * cell, b.y + 6 + r * cell];
    const down = i === (at * 5) % SITES.length;
    if (down) {
      g.globalAlpha = 1 - fresh;
      edge(g, x - 10 - fresh * 22, y - 10 - fresh * 22, 20 + fresh * 44, 20 + fresh * 44, 10 + fresh * 22, ALERT, 3);
      g.globalAlpha = 1;
    }
    dot(g, x, y, 11, GROUND);
    dot(g, x, y, 8, down ? ALERT : hue);
  });
  // one terminal's day, on and off
  const [x0, y0, w] = [b.x, b.y + b.h - 16, 80 * cell];
  text(g, tight ? "One day" : "One terminal, one day", x0, y0 - 14, { size: 26, color: DIM });
  [[0, 0.31, 1], [0.31, 0.35, 0], [0.35, 0.78, 1], [0.78, 0.8, 0], [0.8, 1, 1]].forEach(([a, c, on]) => {
    const end = Math.min(c, t * 1.3);
    if (end > a) fill(g, x0 + a * w + 1.5, y0, (end - a) * w - 3, 14, 3, on ? hue : ALERT);
  });
  // alerts, newest first
  const x = b.x + b.w - list;
  text(g, "Live alerts", x, b.y + 24, { color: DIM });
  const step = 88;
  g.save();
  g.beginPath();
  g.rect(x, b.y + 40, list, b.h - 38);
  g.clip();
  const push = smooth(fresh * 5);
  range(Math.floor((b.h - 40) / step) + 1).forEach((i) => {
    const [site, what, bad] = FEED[(((at - i) % FEED.length) + FEED.length) % FEED.length];
    const y = b.y + 46 + (i - 1 + push) * step;
    g.globalAlpha = (i ? 1 : push) * clamp(t * 4 - i * 0.6);
    fill(g, x, y + 12, 5, 54, 2.5, bad ? ALERT : hue);
    text(g, site, x + 24, y + 34, { weight: 560 });
    text(g, what, x + 24, y + 68, { size: 28, color: DIM });
  });
  g.restore();
};

// PlacementIQ: the sample from the case study's own demo.
const RESUME = "Built a *React dashboard with *REST *APIs and a PostgreSQL database. *Deployed it with *Docker.";
const WANTED = ["React", "REST", "APIs", "Deploy", "Docker", "-TypeScript", "-Design", "-Tests", "-Kubernetes", "-Frontend", "-Engineer", "-Write"];
const placementiq: View = (f) => {
  const { g, t, hue, tight } = f;
  const found = WANTED.filter((w) => w[0] !== "-").length;
  const b = slide(f, [`${found} of ${WANTED.length} key words found`, `${found} of ${WANTED.length} key words found`], ["Sample résumé and job description. Gemini then suggests concrete fixes.", "Sample résumé and job description."]);
  const half = b.w * (tight ? 0.47 : 0.44);
  text(g, "The résumé says", b.x, b.y + 26, { color: DIM });
  marked(g, RESUME, b.x, b.y + (tight ? 76 : 92), half, tight ? 30 : 40, hue, (n) => t * 7 > n + 1);
  const left = b.x + b.w * (tight ? 0.54 : 0.52);
  text(g, "The job asks for", left, b.y + 26, { color: DIM });
  const [size, tall] = tight ? [28, 46] : [33, 60];
  let [x, y] = [left, b.y + 48];
  WANTED.slice(0, tight ? -4 : undefined).forEach((w, i) => {
    const missing = w[0] === "-";
    const word = missing ? w.slice(1) : w;
    font(g, size, 480);
    const long = g.measureText(word).width + size * 1.1;
    if (x + long > b.x + b.w) [x, y] = [left, y + tall + 14];
    g.globalAlpha = clamp(t * 16 - i);
    if (missing) edge(g, x + 1.5, y + 1.5, long - 3, tall - 3, 5, SOFT, 2.5);
    else fill(g, x, y, long, tall, 5, hue);
    text(g, word, x + size * 0.55, y + tall * 0.69, { size, weight: 480, color: missing ? INK : DARK });
    x += long + 14;
  });
  g.globalAlpha = 1;
  if (tight) text(g, "and 4 more", x + 8, y + tall * 0.69, { size: 28, color: DIM });
  // the match so far, a piece for each word
  const piece = (b.w + 8) / WANTED.length;
  if (!tight) WANTED.forEach((_, i) => fill(g, b.x + i * piece, b.y + b.h - 34, piece - 8, 14, 3, i < found && t * 7 > i + 1 ? hue : FAINT));
};

// This site: how long the last frames took, as they happen.
const frames = new Float32Array(96).fill(16.7);
let latest = 0;
const website: View = (f) => {
  const { g, t, hue } = f;
  const { calls, triangles, frame, last } = rigState.stats;
  frames[latest++ % frames.length] = last;
  const b = slide(f, [`${Math.round(1000 / Math.max(frame, 1))} frames a second, right now`, `${Math.round(1000 / Math.max(frame, 1))} frames a second, live`], [`This page, measured as you look at it: ${thousands(triangles)} triangles in ${calls} draw calls.`, `${thousands(triangles)} triangles in ${calls} draw calls.`]);
  const [y0, y1, w] = [b.y + 66, b.y + b.h - 10, b.w / frames.length];
  const Y = (ms: number) => y1 - Math.min(1, ms / 33.4) * (y1 - y0);
  range(Math.floor(frames.length * clamp(t * 1.2))).forEach((i) => {
    const ms = frames[(latest + i) % frames.length];
    fill(g, b.x + i * w, Y(ms), w - 4, y1 - Y(ms), [2, 2, 0, 0], ms > 25 ? SOFT : hue);
  });
  path(g, [[b.x, y1], [b.x + b.w, y1]], FAINT, 2);
  path(g, [[b.x, Y(16.7)], [b.x + b.w, Y(16.7)]], INK, 3, [10, 9]);
  // above the plot, where no bar can reach it
  path(g, [[b.x, b.y + 22], [b.x + 46, b.y + 22]], INK, 3, [10, 9]);
  text(g, "16.7 ms a frame, or 60 a second", b.x + 64, b.y + 32, { size: 28 });
};

// ---- How each one works.

// Payments run through three gates, and most are left alone.
const recoveropsHow: View = (f) => {
  const { g, t, s, hue, tight } = f;
  const b = slide(f, ["Would a message change anything?", "Would a message help?"], ["A sketch of the engine. Every decision goes into a hash-chained log.", "A sketch. Every decision is logged."]);
  const gates = [0.32, 0.565, 0.81].map((k) => b.x + b.w * k);
  const [y0, y1] = [b.y + 14, b.y + b.h - 62];
  ["Causal uplift", "Net value", "29 rules"].forEach((name, i) => {
    fill(g, gates[i] - 3, y0, 6, (y1 - y0) * smooth(t * 1.6 - i * 0.35), 3, hue);
    text(g, name, gates[i], y1 + 44, { align: "center", weight: 520 });
  });
  if (!tight) text(g, "Failed payments", b.x, y1 + 44, { color: DIM });
  text(g, tight ? "Sent" : "Contacted", b.x + b.w, y1 + 44, { color: DIM, align: "right" });
  range(46).forEach((i) => {
    const k = s * 0.11 + i / 46;
    const lap = Math.floor(k);
    const x = b.x + b.w * (k % 1);
    const luck = rand(i + lap * 31);
    const stop = luck < 0.4 ? 0 : luck < 0.62 ? 1 : luck < 0.76 ? 2 : 3; // the gate it fails, if any
    const past = stop < 3 ? clamp((x - gates[stop]) / 110) : 0;
    if (past >= 1) return;
    g.globalAlpha = (1 - past) * clamp((k % 1) * 14) * clamp((1 - (k % 1)) * 14);
    dot(g, stop < 3 ? Math.min(x, gates[stop] + 46 * past) : x, y0 + 20 + rand(i * 7 + lap) * (y1 - y0 - 50) + past * past * 60, 11, stop === 3 && x > gates[2] ? hue : ink(0.8));
  });
  g.globalAlpha = 1;
};

// A sentence from a report turns into coded fields, and waits for a signature.
const REPORT = "A *54-year-old *woman developed a *rash two days after starting *amoxicillin *500 *mg.";
const PULLED = [["Age", "54 years"], ["Sex", "Female"], ["Reaction", "Rash"], ["Medicine", "Amoxicillin"], ["Dose", "500 mg"]];
const vigileaiHow: View = (f) => {
  const { g, t, hue, tight } = f;
  const b = slide(f, ["Claude drafts, a person signs", "Claude drafts, a person signs"], ["Sample report. The database itself records every change.", "Sample report. Every change is logged."]);
  marked(g, REPORT, b.x, b.y + (tight ? 36 : 44), b.w * (tight ? 0.48 : 0.46), tight ? 32 : 42, hue, (n) => t / 0.8 > Math.min(n, 4) + 1);
  const [left, row] = [b.x + b.w * 0.56, (b.h - 74) / PULLED.length];
  // where the case has got to
  const stage = t < 4.2 ? 0 : t < 5.3 ? 1 : t < 6.4 ? 2 : 3;
  if (!tight)
    ["Extract", "Code", "Draft", "Sign"].forEach((name, i) => {
      const wide = b.w * 0.115;
      fill(g, b.x + i * wide, b.y + b.h - 58, wide - 12, 5, 2.5, i === stage ? hue : i < stage ? SOFT : FAINT);
      text(g, name, b.x + i * wide, b.y + b.h - 8, { color: i === stage ? INK : DIM, weight: i === stage ? 560 : 430 });
    });
  PULLED.forEach(([name, value], i) => {
    const top = b.y + 8 + i * row;
    path(g, [[left, top + row - 2], [b.x + b.w, top + row - 2]], LINE, 2);
    text(g, name, left, top + row * 0.64, { color: DIM });
    g.globalAlpha = smooth(t / 0.8 - i - 0.6);
    text(g, value, b.x + b.w, top + row * 0.64, { align: "right", weight: 560 });
    g.globalAlpha = 1;
  });
  const signed = smooth((t - 6.4) / 1.6);
  const sy = b.y + b.h - 8;
  text(g, signed > 0 ? "Approved by" : "Waiting for a signature", left, sy, { color: signed > 0 ? INK : DIM });
  const from = b.x + b.w - (tight ? 120 : 190);
  if (signed > 0) path(g, range(Math.floor(60 * signed) + 1).map((i) => [from + (i / 60) * (tight ? 110 : 180), sy - 8 - Math.sin(i * 0.52) * 24 * (1 - i / 80)]), hue, 4);
};

// The words the network really wrote, one at a time.
const echoHow: View = (f) => {
  const { g, t, s, hue, tight } = f;
  const b = slide(f, ["It writes one word at a time", "It writes one word at a time"], ["The GRU's own words, at temperature 0.5. The squares are a sketch of its memory.", "The GRU's own words. The squares are a sketch."]);
  const prompt = STORY.prompt.split(" ");
  const words = [...prompt, ...STORY.text.split(" ")];
  const shown = Math.min(words.length, prompt.length + Math.floor(t * 2.4));
  const size = tight ? 32 : 44;
  let [x, y] = [b.x, b.y + 44];
  words.slice(0, shown).forEach((word, i) => {
    font(g, size, 450);
    const long = g.measureText(word).width;
    if (x + long > b.x + b.w) [x, y] = [b.x, y + size * 1.42];
    text(g, word, x, y, { size, color: i < prompt.length ? DIM : i === shown - 1 ? hue : INK });
    x += long + size * 0.28;
  });
  if (shown === words.length || Math.floor(s * 2) % 2) fill(g, x, y - size * 0.76, 4, size, 2, hue);
  const [cols, rows] = [tight ? 32 : 38, tight ? 2 : 3];
  const cell = b.w / cols;
  const into = smooth(((t * 2.4) % 1) * 1.8);
  range(cols * rows).forEach((i) => {
    const [a, c] = [rand(i + (shown - 1) * 53), rand(i + shown * 53)];
    g.globalAlpha = 0.1 + 0.8 * (a + (c - a) * into) ** 2;
    fill(g, b.x + (i % cols) * cell, b.y + b.h - (rows - Math.floor(i / cols)) * cell, cell - 4, cell - 4, 4, hue);
  });
  g.globalAlpha = 1;
};

// Every stage of a run, what it came to over the two months, and who does it.
const CREW: [string, string, string, string[]][] = [
  ["Scan", "1,804", "roles found on 200+ job boards", ["Hunter"]],
  ["Verify", "96", "fake listings blocked before scoring", ["Verifier", "Intel"]],
  ["Score", "1,438", "roles rated from 0 to 100", ["Scorer"]],
  ["Tailor", "106", "résumés and letters fitted to a role", ["Tailor", "Writer"]],
  ["Apply", "18", "applications sent", ["Form Filler"]],
  ["Follow up", "1,371", "emails sorted", ["Mailer", "Calendar", "Outreach", "Strategist"]],
];
const markHow: View = (f) => {
  const { g, t, hue, tight } = f;
  const b = slide(f, ["Eleven agents, one run", "Eleven agents, one run"], ["Run headless on Claude Code. Totals from 47 runs in two months.", "Totals from 47 runs in two months."]);
  const step = Math.floor(t / 1.8) % CREW.length;
  const into = (t / 1.8) % 1;
  const w = b.w / CREW.length;
  CREW.forEach(([name, , , agents], i) => {
    const x = b.x + i * w;
    const on = i === step;
    fill(g, x, b.y + 12, w - 12, 5, 2.5, FAINT);
    fill(g, x, b.y + 12, (w - 12) * (i < step ? 1 : on ? smooth(into * 1.3) : 0), 5, 2.5, on ? hue : SOFT);
    text(g, name, x, b.y + 62, { size: tight ? 27 : 34, weight: 560, color: on ? INK : DIM });
    if (tight) return;
    agents.forEach((a, k) => text(g, a, x, b.y + 108 + k * 40, { size: 28, color: on ? hue : i < step ? DIM : SOFT }));
  });
  g.globalAlpha = clamp(into * 6) * clamp((1 - into) * 8);
  const [, total, what, agents] = CREW[step];
  if (tight) text(g, agents.join(", "), b.x, b.y + 116, { size: 28, color: DIM });
  const wide = text(g, total, b.x - 4, b.y + b.h - 12, { size: tight ? 96 : 132, weight: 540 });
  wrapped(g, what, b.w - wide - 40, tight ? 32 : 40, 450).forEach((row, i, all) => text(g, row, b.x + wide + 28, b.y + b.h - 14 - (all.length - 1 - i) * 42, { size: tight ? 32 : 40 }));
  g.globalAlpha = 1;
};

const nexusHow: View = (f) => {
  const { g, t, hue, tight } = f;
  const b = slide(f, ["Playback starts before the clip has loaded", "It plays while it loads"], ["A sketch of HLS: each piece comes at the quality the connection allows.", "A sketch of streaming, piece by piece."]);
  const [n, levels, side] = [14, 4, tight ? 92 : 110];
  const [x0, w, y0, y1] = [b.x + side, (b.w - side) / n, b.y + 18, b.y + b.h - 50];
  const Y = (level: number) => y1 - ((y1 - y0) * level) / levels;
  const head = clamp((t * 1.35) / n) * n;
  range(levels).forEach((i) => path(g, [[x0, Y(i + 1)], [b.x + b.w, Y(i + 1)]], LINE, 2));
  text(g, "Sharp", b.x, Y(levels) + 10, { size: 28, color: DIM });
  text(g, "Soft", b.x, Y(1) + 10, { size: 28, color: DIM });
  range(n).forEach((i) => {
    const level = i === 0 ? 1 : i === 1 ? 2 : 2 + Math.floor(rand(i + 11) * 2.99);
    const got = smooth(t * 1.7 + 2.4 - i);
    if (got <= 0) return;
    const [x, wide, played] = [x0 + i * w, (w - 6) * got, i < head];
    g.globalAlpha = played ? 0.2 : 0.09;
    fill(g, x, Y(level), wide, y1 - Y(level), 0, played ? hue : INK);
    g.globalAlpha = 1;
    fill(g, x, Y(level) - 4, wide, 8, 3, played ? hue : SOFT);
  });
  const [x, y] = [x0 + (b.w - side - 6) * (head / n), b.y + b.h - 14];
  fill(g, x0, y - 3, b.w - side - 6, 6, 3, FAINT);
  fill(g, x0, y - 3, x - x0, 6, 3, hue);
  dot(g, x, y, 12, INK);
};

// A bare event meets the record the page already holds, and becomes an alert someone can act on.
const hughesHow: View = (f) => {
  const { g, t, hue, tight } = f;
  const b = slide(f, ["Every alert names its terminal", "Every alert names its terminal"], ["Sample data. Pushed live over STOMP, and scoped to each customer's own terminals.", "Sample data, pushed live over STOMP."]);
  const k = (t * 0.3) % 1;
  const [join, out] = [smooth(k * 3), smooth(k * 3 - 1.1)];
  const w = b.w * 0.36;
  const tall = Math.min((b.h - 34) / 2, 160);
  const top = b.y + (b.h - tall * 2 - 20) / 2;
  const card = (x: number, y: number, h: number, name: string, rows: string[][], wide: number) => {
    fill(g, x, y, wide, h, 8, ink(0.06));
    const step = h / 3.4;
    text(g, name, x + 24, y + step * 0.86, { size: 28, color: DIM });
    rows.forEach(([a, v], i) => {
      text(g, a, x + 24, y + step * (1.84 + i * 0.94), { size: tight ? 27 : 30, color: DIM });
      text(g, v, x + wide - 24, y + step * (1.84 + i * 0.94), { size: tight ? 27 : 30, weight: 560, align: "right" });
    });
  };
  const [y1, y2] = [top, top + tall + 20];
  const meet = [b.x + b.w * 0.45, top + tall + 10];
  for (const y of [y1 + tall / 2, y2 + tall / 2]) {
    path(g, [[b.x + w, y], meet], FAINT, 3);
    if (join < 1) dot(g, b.x + w + (meet[0] - b.x - w) * join, y + (meet[1] - y) * join, 10, hue);
  }
  path(g, [meet, [b.x + b.w * 0.52, meet[1]]], FAINT, 3);
  card(b.x, y1, tall, "Event", [["Terminal", "4127"], ["State", "Offline"]], w);
  card(b.x, y2, tall, "Saved record", [["Terminal", "4127"], ["Site", "Site 12"]], w);
  const [x, wide] = [b.x + b.w * 0.53, b.w * 0.47];
  g.globalAlpha = 0.25 + 0.75 * out;
  const [y, h] = [meet[1] - 100, 200];
  fill(g, x, y, wide, h, 8, ink(0.1));
  fill(g, x, y, 6, h, [8, 0, 0, 8], out > 0.5 ? ALERT : FAINT);
  text(g, out > 0.5 ? "Site 12 went offline" : "…", x + 32, y + 62, { size: tight ? 32 : 40, weight: 560 });
  if (out > 0.5) {
    text(g, "Terminal 4127, just now", x + 32, y + 106, { color: DIM, size: tight ? 26 : 30 });
    text(g, "Open terminal", x + 32, y + 162, { color: hue, weight: 520 });
  }
  g.globalAlpha = 1;
};

// Two sides of one platform: students practise, the placement cell exports.
const TALK: [boolean, string][] = [
  [false, "Tell me about a project you built."],
  [true, "A dashboard for our college drives."],
  [false, "What would you do differently?"],
];
const SHEET = [["Student", "Branch", "CGPA", "Status"], ["Student 1", "CSE", "8.9", "Shortlisted"], ["Student 2", "IT", "8.1", "Applied"], ["Student 3", "ECE", "9.2", "Interview"], ["Student 4", "CSE", "7.8", "Applied"]];
const placementiqHow: View = (f) => {
  const { g, t, hue, tight } = f;
  const b = slide(f, ["Students practise, placement cells export", t < 5 ? "Students practise" : "Placement cells export"], ["Sample data. An AI mock interview, and every applicant to Excel in one click.", t < 5 ? "An AI mock interview." : "Sample data. To Excel in one click."]);
  const half = tight ? b.w : b.w * 0.43;
  if (!tight || t < 5)
    TALK.reduce((y, [mine, said], i) => {
      const on = smooth(t * 0.9 - i * 0.9);
      const rows = wrapped(g, said, half * 0.72, 30, 450);
      const wide = Math.max(...rows.map((r) => g.measureText(r).width)) + 48;
      const [x, h] = [mine ? b.x + half - wide : b.x, rows.length * 40 + 34];
      g.globalAlpha = on;
      fill(g, x, y + (1 - on) * 18, wide, h, 14, mine ? hue : ink(0.12));
      rows.forEach((r, k) => text(g, r, x + 24, y + (1 - on) * 18 + 47 + k * 40, { color: mine ? DARK : INK }));
      g.globalAlpha = 1;
      return y + h + 16;
    }, b.y + 10);
  if (tight && t < 5) return;
  const [left, wide] = tight ? [b.x, b.w] : [b.x + b.w * 0.5, b.w * 0.5];
  const row = Math.min(72, b.h / SHEET.length);
  const cols = [0, 0.29, 0.52, 0.7];
  SHEET.forEach((cells, r) => {
    const y = b.y + 6 + r * row;
    if (r === 0) fill(g, left, y, wide, row - 4, 4, hue);
    else path(g, [[left, y + row - 4], [left + wide, y + row - 4]], LINE, 2);
    g.globalAlpha = r === 0 ? 1 : smooth((tight ? t - 5 : t) * 1.6 - r * 0.5);
    cells.forEach((v, c) => text(g, v, left + 18 + cols[c] * wide, y + row * 0.62, { size: 28, color: r ? INK : DARK, weight: r ? 430 : 560 }));
    g.globalAlpha = 1;
  });
  if (tight) return;
  const [y, done] = [b.y + b.h - 60, t > 4];
  if (done) fill(g, left, y, 276, 58, 6, hue);
  else edge(g, left + 1.5, y + 1.5, 273, 55, 6, SOFT, 2.5);
  text(g, done ? "Exported to Excel" : "Export to Excel", left + 138, y + 39, { size: 28, weight: 480, align: "center", color: done ? DARK : INK });
};

// The plan of the city drawing itself, file by file.
let plan: Plan | undefined;
const websiteHow: View = (f) => {
  const { g, t, tight } = f;
  plan ??= drawPlan();
  const b = slide(f, ["One plot for every source file", "One plot for every file"], ["Seven projects and this site.", "Seven projects and this site."]);
  const shown = clamp(t / 6);
  const k = (b.h + 34) / 24;
  const [cx, cy] = [b.x + b.w - 11.6 * k, b.y + b.h / 2 + 26];
  plan.blocks.forEach((p) => fill(g, cx + p.x * k, cy + p.z * k, p.w * k, p.d * k, 2, ink(0.07)));
  plan.buildings.slice(0, Math.floor(plan.buildings.length * shown)).forEach((p) => {
    g.globalAlpha = 0.4 + Math.min(0.6, p.floors / 60);
    fill(g, cx + p.x * k, cy + p.z * k, Math.max(2, p.w * k - 1), Math.max(2, p.d * k - 1), 1, HUES[p.district]);
  });
  g.globalAlpha = 1;
  text(g, thousands(plan.buildings.length * shown), b.x - 5, b.y + b.h * 0.56, { size: tight ? 100 : 150, weight: 540 });
  text(g, "files", b.x, b.y + b.h * 0.56 + 48, { size: 34, color: DIM });
};

const VIEWS = [
  [recoverops, recoveropsHow],
  [vigileai, vigileaiHow],
  [echo, echoHow],
  [mark, markHow],
  [nexus, nexusHow],
  [hughes, hughesHow],
  [placementiq, placementiqHow],
  [website, websiteHow],
];
const HOLD = [7, 11]; // seconds each view is held
const FADE = 0.35;

// Which view is up `stay` seconds after arriving, how long it has been up, and how far it is faded out.
export function viewAt(stay: number) {
  const k = stay % (HOLD[0] + HOLD[1]);
  const view = k < HOLD[0] ? 0 : 1;
  const on = view ? k - HOLD[0] : k;
  const first = stay < HOLD[0];
  return { view, on, held: on / HOLD[view], veil: 1 - Math.min(first ? 1 : clamp(on / FADE), stay > 0 ? clamp((HOLD[view] - on) / FADE) : 1) };
}

export function drawScreen(g: G, i: number, t: number, s: number, stay: number, tight: boolean) {
  family = getComputedStyle(document.body).getPropertyValue("--font-sans-face").trim() || "sans-serif";
  const { view, on, held, veil } = viewAt(stay);
  const w = tight ? UNITS.tight : UNITS.wide;
  const k = SIZE.width / w;
  const h = SIZE.height / k;
  const m = tight ? 44 : 60;
  g.setTransform(k, 0, 0, k, 0, 0);
  g.globalAlpha = 1;
  g.fillStyle = GROUND;
  g.fillRect(0, 0, w, h);
  VIEWS[i][view]({ g, w, h, m, tight, hue: HUES[i], t: view ? on : clamp(t), s, view, held });
  g.globalAlpha = 1;
  // the light of the sky on the glass
  const sky = g.createLinearGradient(0, 0, 0, h * 0.6);
  sky.addColorStop(0, ink(0.07));
  sky.addColorStop(1, ink(0));
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  if (!veil) return;
  g.globalAlpha = veil;
  g.fillStyle = GROUND;
  g.fillRect(0, 0, w, h);
}
