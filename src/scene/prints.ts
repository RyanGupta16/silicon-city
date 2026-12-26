import * as THREE from "three";

// What's printed on the objects, or shown on their screens: one picture for each, drawn here as they're set out.

type G = CanvasRenderingContext2D;
type Print = [w: number, h: number, draw: (g: G, w: number, h: number) => void];
const PAPER = "#f3ecdd";
const INK = "#2b2824";
const FAINT = "#c9bfab";
const SERIF = 'Charter, "Iowan Old Style", Georgia, serif';

let sans = "sans-serif";
function text(g: G, s: string, x: number, y: number, size: number, { color = INK, weight = 500, face = sans, align = "left" as CanvasTextAlign } = {}) {
  g.font = `${weight} ${size}px ${face}`;
  g.textAlign = align;
  g.fillStyle = color;
  g.fillText(s, x, y);
}
const bar = (g: G, x: number, y: number, w: number, h: number, color = FAINT) => {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
};
const fill = (g: G, w: number, h: number, color: string) => bar(g, 0, 0, w, h, color);
// Lines of words, set to a width. `mark` paints behind the words it knows.
function set(g: G, words: string, x: number, y: number, w: number, size: number, lead: number, { mark, ...style }: { mark?: (word: string) => string | undefined; face?: string; color?: string; weight?: number } = {}) {
  let at = x;
  for (const word of words.split(" ")) {
    text(g, "", 0, 0, size, style);
    const long = g.measureText(word).width;
    if (at + long > x + w) {
      at = x;
      y += lead;
    }
    const paint = mark?.(word);
    if (paint) bar(g, at - size * 0.14, y - size * 0.86, long + size * 0.28, size * 1.16, paint);
    text(g, word, at, y, size, style);
    at += long + size * 0.27;
  }
  return y + lead;
}

// VigileAI: the 28 fields its test scores in every report. Which values they hold is the reporter's business.
const FIELDS: [string, string[]][] = [
  ["Patient", ["Initials", "Age", "Unit of age", "Sex", "Weight", "Unit of weight", "Country"]],
  ["Medicine", ["Name", "Dose", "Route", "Indication", "Start date", "Stop date", "Action taken"]],
  ["Seriousness", ["Serious", "Death", "Life-threatening", "Hospital stay", "Disability", "Birth defect", "Other", "Other, in words"]],
  ["Reporter", ["Type", "Name", "Country"]],
  ["Event", ["Description", "Onset date", "Outcome"]],
];
const report: Print = [1300, 825, (g, w, h) => {
  fill(g, w, h, PAPER);
  text(g, "Case safety report", 150, 92, 46, { weight: 600 });
  bar(g, 60, 122, w - 120, 4, INK);
  const spots = [[60, 178], [460, 178], [860, 178], [60, 560], [460, 560]];
  FIELDS.forEach(([name, fields], i) => {
    const [x, y] = spots[i];
    text(g, name, x, y, 27, { color: "#b0432f", weight: 600 });
    fields.forEach((f, k) => {
      const at = y + 40 + k * 41;
      text(g, f, x, at, 23);
      bar(g, x + 196, at - 15, 90 + ((k * 53 + i * 31) % 70), 14);
      g.strokeStyle = "#3f7a5c";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(x + 172 - 6, at - 9);
      g.lineTo(x + 172, at - 2);
      g.lineTo(x + 172 + 11, at - 18);
      g.stroke();
    });
  });
  text(g, "Reviewed and signed by a person", 860, 640, 23);
  bar(g, 860, 752, 380, 3, INK);
  g.strokeStyle = "#27407a";
  g.lineWidth = 5;
  g.lineJoin = g.lineCap = "round";
  g.beginPath();
  for (let i = 0; i <= 90; i++) {
    const t = i / 90;
    g[i ? "lineTo" : "moveTo"](884 + t * 250 + Math.sin(t * 26) * 13, 722 - Math.sin(t * 21 + 0.8) * 34 * (1 - t * 0.55));
  }
  g.stroke();
}];

// ECHO: a prompt, and what the GRU went on to write (results/samples in the repository, temperature 0.5). Its first
// word is the one on the tag, above the pages.
const book: Print = [1536, 1280, (g, w, h) => {
  fill(g, w, h, PAPER);
  const top = 176;
  text(g, "loved", 271, 122, 118, { face: SERIF, align: "center" });
  const next = set(g, "Once upon a time, there was a little girl named Lily. She", 110, top + 250, 560, 84, 112, { face: SERIF });
  bar(g, 110, next - 40, 90, 6, "#8a7fc0");
  text(g, "The prompt", 110, next + 26, 32, { face: SERIF, color: "#7d735f" });
  set(g, "to play with her toys and read the book. One day, her mom said, \u201cIt\u2019s time to go home, Lily. You have to follow the rules and make sure to be careful.\u201d Lily felt happy and happy. She learned that it\u2019s important to be careful and listen to her mom", 880, top + 170, 560, 47, 72, { face: SERIF });
  text(g, "Written by the GRU", 880, h - 74, 32, { face: SERIF, color: "#7d735f" });
  // the shade that gathers in the fold
  const fold = g.createLinearGradient(w / 2 - 110, 0, w / 2 + 110, 0);
  for (const [at, a] of [[0, 0], [0.5, 0.42], [1, 0]]) fold.addColorStop(at, `rgb(88 66 40 / ${a})`);
  g.fillStyle = fold;
  g.fillRect(w / 2 - 110, top, 220, h - top);
}];

// NEXUS: a clip playing, the part of it that has arrived marked off in pieces.
const player: Print = [1536, 864, (g, w, h) => {
  const sky = g.createLinearGradient(0, 0, 0, h * 0.8);
  for (const [at, c] of [[0, "#241a33"], [0.45, "#6b2f4f"], [0.75, "#c26a55"], [1, "#efb27a"]] as const) sky.addColorStop(at, c);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#f8d9a8";
  g.beginPath();
  g.arc(w * 0.64, h * 0.53, 74, 0, Math.PI * 2);
  g.fill();
  // ranges of hills, each darker than the one behind
  ["#8f4557", "#64304a", "#3c203a", "#1d1424"].forEach((c, k) => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      const u = x / w;
      g.lineTo(x, h * (0.56 + k * 0.095) - (Math.sin(u * (5 + k * 2.3) + k * 1.9) * 46 + Math.abs(Math.sin(u * (13 + k * 5) + k)) * (54 - k * 6) + Math.sin(u * 61 + k * 4) * 5));
    }
    g.lineTo(w, h);
    g.fill();
  });
  const shade = g.createLinearGradient(0, h * 0.68, 0, h);
  shade.addColorStop(0, "rgb(12 9 16 / 0)");
  shade.addColorStop(1, "rgb(12 9 16 / 0.85)");
  g.fillStyle = shade;
  g.fillRect(0, 0, w, h);
  text(g, "NEXUS", 64, 104, 60, { color: "#fff6ea", weight: 700 });
  g.fillStyle = "rgb(16 11 20 / 0.55)";
  g.beginPath();
  g.arc(w / 2, h * 0.46, 104, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#fff6ea";
  g.beginPath();
  g.moveTo(w / 2 - 34, h * 0.46 - 54);
  g.lineTo(w / 2 + 60, h * 0.46);
  g.lineTo(w / 2 - 34, h * 0.46 + 54);
  g.fill();
  const N = 14;
  const wide = (w - 128 - (N - 1) * 10) / N;
  for (let i = 0; i < N; i++) bar(g, 64 + i * (wide + 10), h - 92, wide, 14, i < 5 ? "#f0a0b9" : i < 9 ? "rgb(255 246 234 / 0.75)" : "rgb(255 246 234 / 0.25)");
  g.fillStyle = "#fff6ea";
  g.beginPath();
  g.arc(64 + 5 * (wide + 10) - 5, h - 85, 19, 0, Math.PI * 2);
  g.fill();
}];

// PlacementIQ: a résumé with the words a job description asks for picked out, as the keyword check on this site finds them.
const WANTED = /^(React|REST|APIs|Docker)/;
const resume: Print = [900, 1184, (g, w, h) => {
  fill(g, w, h, "#f8f4ea");
  bar(g, 76, 80, 380, 44, INK);
  bar(g, 76, 146, 250, 16);
  bar(g, 76, 196, w - 152, 4, INK);
  const lines = (y: number, n: number, seed: number) => { for (let i = 0; i < n; i++) bar(g, 76, y + i * 34, (w - 152) * (0.62 + ((seed * 37 + i * 61) % 38) / 100), 13); return y + n * 34; };
  const head = (s: string, y: number) => text(g, s, 76, y, 37, { weight: 600 });
  head("Projects", 262);
  const y = set(g, "Built a React dashboard with REST APIs and a PostgreSQL database. Deployed it with Docker.", 76, 326, w - 152, 41, 64, { mark: (word) => (WANTED.test(word) ? "#f0cf62" : undefined) });
  lines(y, 3, 3);
  head("Experience", y + 168);
  lines(y + 200, 5, 7);
  head("Education", y + 436);
  lines(y + 468, 2, 5);
}];

const PRINTS: Partial<Record<number, Print>> = { 1: report, 2: book, 4: player, 6: resume };

export function printFor(district: number) {
  const canvas = document.createElement("canvas");
  const [w, h, draw] = PRINTS[district] ?? [4, 4, () => {}];
  canvas.width = w;
  canvas.height = h;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const paint = () => {
    sans = getComputedStyle(document.body).getPropertyValue("--font-sans-face").trim() || "sans-serif";
    draw(canvas.getContext("2d")!, w, h);
    texture.needsUpdate = true;
  };
  paint();
  if (document.fonts.status !== "loaded") document.fonts.ready.then(paint); // again, once the typeface is in
  return texture;
}
