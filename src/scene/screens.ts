import { HUES } from "@/content/hues";
import { CURVES, FIELDS, FUNNEL, PASS, QINI, SCORES, STORY } from "@/content/results";
import { drawPlan, type Plan } from "./plan";
import { rigState } from "./stations";

// What the displays show, drawn on canvas. Every view is laid out like one slide: a sentence that says what it shows,
// the exhibit, and a line on what was measured. Each project has two. The first is a result, and fills in as the object
// in front of it is assembled (`t`, 0 to 1). Stay, and the second explains how the project works (`t` counts its
// seconds on show). `s` is a running clock in seconds. Nothing here is sample data: every figure and step comes from the project itself.

export const SIZE = { width: 1280, height: 720 }; // of the canvas, in pixels
const UNITS = { wide: 1280, tight: 880 }; // how much fits across: on a phone everything is drawn larger
const INK = "#f6efe2";
const DIM = "#bdb9b1";
const GROUND = "#16181b";
const ALERT = "#ff8f78";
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
// Named parts, one to a row. They arrive in turn, and on the second view one after another is picked out.
function listed(f: Frame, b: Box, items: [string, string][]) {
  const { g, t, view, hue, tight } = f;
  const step = b.h / items.length;
  const name = tight ? 230 : 300;
  const on = view ? Math.floor(t / 2.2) % items.length : -1;
  items.forEach(([head, detail], i) => {
    const y = b.y + step * (i + 0.5);
    g.globalAlpha = smooth(view ? t * 1.4 - i * 0.45 : t * 2 - i * 0.3);
    if (i) path(g, [[b.x, y - step / 2], [b.x + b.w, y - step / 2]], LINE, 2);
    fill(g, b.x, y - step * 0.26, 6, step * 0.52, 3, i === on || !view ? hue : FAINT);
    text(g, head, b.x + 30, y + 11, { size: tight ? 30 : 36, weight: 560 });
    text(g, detail, b.x + 30 + name, y + 11, { size: tight ? 27 : 33, color: i === on ? INK : DIM });
    g.globalAlpha = 1;
  });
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

const hughes: View = (f) => {
  const b = slide(f, ["Every terminal in one place", "Every terminal in one place"], ["History kept for each terminal. The portal is private to Hughes and its customers.", "History for each terminal."]);
  listed(f, b, [
    ["Signal quality", "Charted over time"],
    ["Throughput", "Charted over time"],
    ["Traffic", "Charted over time"],
    ["Availability", "With an online and offline timeline"],
  ]);
};

const placementiq: View = (f) => {
  const b = slide(f, ["Résumé feedback from Gemini", "Résumé feedback from Gemini"], ["The résumé is checked against a job description.", "Checked against a job description."]);
  listed(f, b, [
    ["Score", "Fit for the job, out of 100"],
    ["Keywords", "What the résumé is missing"],
    ["Strengths", "What already works"],
    ["Fixes", "Concrete suggestions"],
  ]);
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

const recoveropsHow: View = (f) => {
  const b = slide(f, ["Who gets a message", "Who gets a message"], ["Every decision goes into a hash-chained log.", "Every decision is logged."]);
  listed(f, b, [
    ["Causal uplift", "Who pays only if contacted"],
    ["Net value", "Amount won back, less costs"],
    ["Policy gate", "29 rules, 18 cite a regulation"],
    ["Audit log", "Every decision is verifiable"],
  ]);
};

const vigileaiHow: View = (f) => {
  const b = slide(f, ["Claude drafts, a person signs", "Claude drafts, a person signs"], ["The database itself records every change.", "Every change is logged."]);
  listed(f, b, [
    ["Extract", "20+ fields, with confidence scores"],
    ["Code", "MedDRA terms by semantic search"],
    ["Draft", "The case narrative"],
    ["Sign", "A reviewer approves with e-signature"],
  ]);
};

// The words the network really wrote, one at a time.
const echoHow: View = (f) => {
  const { g, t, s, hue, tight } = f;
  const b = slide(f, ["It writes one word at a time", "It writes one word at a time"], ["The GRU's own words, at temperature 0.5.", "The GRU's own words."]);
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
};

// Every stage of a run, what it came to over the two months, and who does it.
const CREW: [string, string, string, string[]][] = [
  ["Scan", "1,804", "roles found on company boards and job sites", ["Hunter"]],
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
  const b = slide(f, ["One platform, built alone", "One platform, built alone"], ["Built with Next.js, Supabase and Cloudflare R2.", "Next.js, Supabase and R2."]);
  listed(f, b, [
    ["Watch", "Clips, videos and live streams"],
    ["Team up", "Communities, squads, find players"],
    ["Compete", "Ranked play and trending"],
    ["Talk", "Direct messages and notifications"],
  ]);
};

const hughesHow: View = (f) => {
  const b = slide(f, ["Every alert names its terminal", "Every alert names its terminal"], ["Usage and state-change alerts, pushed live to each group.", "Usage and state alerts, live."]);
  listed(f, b, [
    ["Push", "The backend sends it over STOMP"],
    ["Look up", "The portal finds the terminal"],
    ["Alert", "A pop-up and the bell name it"],
    ["Open", "One click to the terminal's page"],
  ]);
};

const placementiqHow: View = (f) => {
  const b = slide(f, ["Practice and placement together", "Practice and placement"], ["One platform for students and the placement cell.", "For students and placement cells."]);
  listed(f, b, [
    ["Interview", "5 HR and 4 technical questions"],
    ["Feedback", "Written by Gemini after the round"],
    ["Drives", "Students apply, the cell runs them"],
    ["Export", "Applicants to Excel in one click"],
  ]);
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
