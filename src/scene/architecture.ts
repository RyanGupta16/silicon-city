import * as THREE from "three";
import { BOULEVARD, CORE, FLOOR, mulberry32, PARK, POOL, SITE, TOWER, type Plan, type Rect, type Street } from "./plan";

// Turns the plan into geometry: one merged mesh for everything built, so the whole city is a single draw call. Forms
// follow the language of the file: glass towers for TypeScript, stone with setbacks for Python, round towers for SQL,
// low brick for markup and scripts. Heights are never adjusted: the top floor is where the last line of code puts it.

// What a surface is made of; the shader (cityMaterial.ts) draws each one.
const MAT = {
  glass: 0, stone: 1, ribbon: 2, brick: 3, roof: 4, metal: 5, planted: 6, plain: 7, solar: 8, beacon: 9, paving: 10, lawn: 11, paint: 12, asphalt: 13, water: 14,
  lantern: 15, skylight: 16, timber: 17, pool: 18, sheet: 19,
} as const;
type Mat = (typeof MAT)[keyof typeof MAT];
type P2 = [number, number];
type Tint = [number, number, number];
type Site = { file: number; district: number; x: number; z: number; h: number; kind?: number; lit?: boolean };

const bytes = (hex: string) => new THREE.Color(hex).toArray().map((v) => Math.round(v * 255)) as Tint; // linear
const tone = (hex: string, toward: string, k: number) => new THREE.Color(hex).lerp(new THREE.Color(toward), k).toArray().map((v) => Math.round(v * 255)) as Tint;

// Every district has an architect of its own: a palette, the forms it favours, and what it does with its roofs. The
// material still says which language a file is written in, and the height how long it is.
type Mid = "block" | "pair" | "soft" | "terrace" | "court" | "vault" | "gable" | "stack";
type Tall = "lantern" | "slice" | "twist" | "stack" | "soft";
type Top = "plain" | "garden" | "solar" | "skylight" | "deck" | "pool";
type Style = { glass: string[]; stone: string[]; trim: string; cap: string; mid: Mid[]; tall: Tall[]; tops: Top[] };
const STYLES: Style[] = [
  // RecoverOps, a financial quarter: bronze ribs over deep green glass, pale limestone beside it
  { glass: ["#9a7d4f", "#86704c", "#a88b5a"], stone: ["#d3c9b6", "#c4b99f", "#ddd5c5"], trim: "#cdbb94", cap: "#b58d4e", mid: ["block", "pair", "block"], tall: ["lantern", "slice", "lantern"], tops: ["plain", "solar", "garden", "skylight"] },
  // VigileAI, a clinical campus: white bands, round corners, planted terraces
  { glass: ["#e9e5dd", "#dcd8d0", "#f0ece4"], stone: ["#dcd7cd"], trim: "#eeeae2", cap: "#d8806a", mid: ["soft", "terrace", "block", "soft"], tall: ["soft"], tops: ["garden", "plain", "skylight", "deck"] },
  // ECHO, a school of architecture: shifted boxes, one on top of another, in pale violet-grey concrete
  { glass: ["#b5afc2", "#a29cb2", "#c5c0cd"], stone: ["#b9b4c0", "#a7a2ae"], trim: "#cfcad8", cap: "#8d82a8", mid: ["stack", "stack", "block"], tall: ["stack"], tops: ["plain", "skylight", "garden"] },
  // MARK XLVII, the old industrial wealth: travertine and terracotta, stepped, with copper roofs
  { glass: ["#8c5b3f"], stone: ["#cfae84", "#b98a62", "#d9c3a0", "#a8694a", "#c79b70"], trim: "#e2cfae", cap: "#c07a48", mid: ["block"], tall: ["lantern"], tops: ["plain", "deck", "plain"] },
  // NEXUS, an entertainment quarter: dark glass in a diagonal frame, cut at an angle or turning as it climbs
  { glass: ["#5a4247", "#4a393d", "#6b4d53"], stone: ["#a5949a", "#8c7a80"], trim: "#8a7076", cap: "#84525c", mid: ["block", "pair", "court", "terrace"], tall: ["slice", "twist", "slice"], tops: ["deck", "pool", "plain", "skylight"] },
  // Hughes, an engineering estate: brushed aluminium, barrel roofs
  { glass: ["#b3bcc4", "#9eaab4", "#c6cdd2"], stone: ["#b4b9bd"], trim: "#cdd3d8", cap: "#7f97aa", mid: ["vault", "block", "vault", "pair"], tall: ["lantern", "slice"], tops: ["solar", "plain", "solar"] },
  // PlacementIQ, a university: sandstone, courtyards, tiled roofs
  { glass: ["#d2b98d", "#c4a878", "#dcc7a2"], stone: ["#d8c096"], trim: "#eadbbb", cap: "#b06a45", mid: ["court", "gable", "gable", "block"], tall: ["lantern"], tops: ["garden", "skylight", "plain"] },
  // this website: graphite and cream, square and exact
  { glass: ["#46474b", "#d9d1c0", "#3b3c40"], stone: ["#cfc7b6"], trim: "#e6decb", cap: "#e6decb", mid: ["block", "pair", "stack"], tall: ["lantern", "stack"], tops: ["skylight", "plain", "deck"] },
];
const BRICK = ["#9a5a42", "#8a4f3d", "#a96a4c", "#7d5142"];

class Builder {
  position: number[] = [];
  normal: number[] = [];
  wall: number[] = []; // bays along the wall, width of one bay
  site: number[] = []; // centre x, centre z, height, file
  data: number[] = []; // material, district, floodlit, language
  tint: number[] = [];
  index: number[] = [];

  private vertex(x: number, y: number, z: number, n: Tint, u: number, bay: number, s: Site, mat: Mat, tint: Tint) {
    this.position.push(x, y, z);
    this.normal.push(n[0] * 127, n[1] * 127, n[2] * 127, 0);
    this.wall.push(u, bay);
    this.site.push(s.x, s.z, s.h, s.file);
    this.data.push(mat, s.district, s.lit ? 1 : 0, s.kind ?? 255);
    this.tint.push(tint[0], tint[1], tint[2], 255);
    return this.position.length / 3 - 1;
  }

  // One upright wall from a to b (outside on the left of travel), with a whole number of bays. Its top may slope.
  side(a: P2, b: P2, y0: number, y1: number, s: Site, mat: Mat, tint: Tint, bayWidth = 0.042, smooth?: [P2, P2], y1b = y1) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 1e-5 || Math.max(y1, y1b) - y0 < 1e-5) return;
    const bays = Math.max(1, Math.round(len / bayWidth));
    const flat: P2 = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len];
    const [na, nb] = smooth ?? [flat, flat];
    const n = (v: P2): Tint => [v[0], 0, v[1]];
    const i = this.vertex(a[0], y0, a[1], n(na), 0, len / bays, s, mat, tint);
    this.vertex(b[0], y0, b[1], n(nb), bays, len / bays, s, mat, tint);
    this.vertex(b[0], y1b, b[1], n(nb), bays, len / bays, s, mat, tint);
    this.vertex(a[0], y1, a[1], n(na), 0, len / bays, s, mat, tint);
    this.index.push(i, i + 3, i + 2, i, i + 2, i + 1);
  }
  flat(poly: P2[], y: number, s: Site, mat: Mat, tint: Tint, down = false) {
    const ids = poly.map(([x, z]) => this.vertex(x, y, z, [0, down ? -1 : 1, 0], x, 1, s, mat, tint));
    for (let k = 1; k < ids.length - 1; k++) this.index.push(ids[0], ids[down ? k : k + 1], ids[down ? k + 1 : k]);
  }
  tri(a: Tint, b: Tint, c: Tint, s: Site, mat: Mat, tint: Tint) {
    const e1 = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const e2 = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    const n = e1.cross(e2).normalize().toArray() as Tint;
    const i = this.vertex(...a, n, a[0], 1, s, mat, tint);
    this.vertex(...b, n, b[0], 1, s, mat, tint);
    this.vertex(...c, n, c[0], 1, s, mat, tint);
    this.index.push(i, i + 1, i + 2);
  }
  quad(a: Tint, b: Tint, c: Tint, d: Tint, s: Site, mat: Mat, tint: Tint) {
    this.tri(a, b, c, s, mat, tint);
    this.tri(a, c, d, s, mat, tint);
  }
  // Walls that lean or turn: a stack of outlines with the same number of corners. Bays run on from storey to storey.
  loft(rings: P2[][], ys: number[], s: Site, mat: Mat, tint: Tint, bayWidth = 0.042) {
    const n = rings[0].length;
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const wide = Math.hypot(rings[0][j][0] - rings[0][k][0], rings[0][j][1] - rings[0][k][1]);
      const bays = Math.max(1, Math.round(wide / bayWidth));
      for (let i = 0; i < rings.length - 1; i++) {
        const [a, b, c, d] = [rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const out: Tint = [(b[1] - a[1]) / len, 0, -(b[0] - a[0]) / len];
        const v = this.vertex(a[0], ys[i], a[1], out, 0, len / bays, s, mat, tint);
        this.vertex(b[0], ys[i], b[1], out, bays, len / bays, s, mat, tint);
        this.vertex(c[0], ys[i + 1], c[1], out, bays, len / bays, s, mat, tint);
        this.vertex(d[0], ys[i + 1], d[1], out, 0, len / bays, s, mat, tint);
        this.index.push(v, v + 3, v + 2, v, v + 2, v + 1);
      }
    }
  }
  // An upright prism with walls and a lid.
  prism(poly: P2[], y0: number, y1: number, s: Site, mat: Mat, top: Mat | null, tint: Tint, topTint = tint, bay?: number) {
    poly.forEach((p, i) => this.side(p, poly[(i + 1) % poly.length], y0, y1, s, mat, tint, bay));
    if (top !== null) this.flat(poly, y1, s, top, topTint);
  }
  // A flat roof behind its parapet.
  deck(poly: P2[], y: number, s: Site, mat: Mat, tint: Tint, rim: Tint, up = 0.014) {
    const c = middle(poly);
    const inner = poly.map((p) => toward(p, c, 0.014));
    rim = rim.map((v) => Math.round(v * 0.5)) as Tint; // weathered, so roofs don't read as outlines
    poly.forEach((p, i) => {
      const j = (i + 1) % poly.length;
      this.side(p, poly[j], y, y + up, s, MAT.plain, rim, 1);
      this.side(inner[j], inner[i], y, y + up, s, MAT.plain, rim, 1);
      this.flat([p, poly[j], inner[j], inner[i]], y + up, s, MAT.plain, rim);
    });
    this.flat(inner, y + 0.001, s, mat, tint);
  }
  drum(x: number, z: number, r: number, y0: number, y1: number, s: Site, mat: Mat, top: Mat | null, tint: Tint, topTint = tint, sides = 28) {
    const pt = (k: number): P2 => [Math.cos((k / sides) * Math.PI * 2), Math.sin((k / sides) * Math.PI * 2)];
    for (let k = 0; k < sides; k++) {
      const [a, b] = [pt(k), pt(k + 1)];
      this.side([x + a[0] * r, z + a[1] * r], [x + b[0] * r, z + b[1] * r], y0, y1, s, mat, tint, 0.042, [a, b]);
    }
    if (top !== null) this.flat(Array.from({ length: sides }, (_, k) => [x + pt(k)[0] * r, z + pt(k)[1] * r] as P2), y1, s, top, topTint);
  }

  dome(x: number, z: number, r: number, y: number, h: number, s: Site, mat: Mat, tint: Tint, sides = 20, rings = 5) {
    const at = (i: number, k: number): Tint => {
      const [a, t] = [(k / sides) * Math.PI * 2, (i / rings) * (Math.PI / 2)];
      return [x + Math.cos(a) * r * Math.cos(t), y + Math.sin(t) * h, z + Math.sin(a) * r * Math.cos(t)];
    };
    for (let i = 0; i < rings; i++)
      for (let k = 0; k < sides; k++) {
        this.tri(at(i, k), at(i + 1, k), at(i, k + 1), s, mat, tint);
        if (i < rings - 1) this.tri(at(i, k + 1), at(i + 1, k), at(i + 1, k + 1), s, mat, tint);
      }
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute("normal", new THREE.Int8BufferAttribute(this.normal, 4, true));
    g.setAttribute("aWall", new THREE.Float32BufferAttribute(this.wall, 2));
    g.setAttribute("aSite", new THREE.Float32BufferAttribute(this.site, 4));
    g.setAttribute("aData", new THREE.Uint8BufferAttribute(this.data, 4));
    g.setAttribute("aTint", new THREE.Uint8BufferAttribute(this.tint, 4, true));
    g.setIndex(new THREE.Uint32BufferAttribute(this.index, 1));
    return g;
  }
}

const rect = (r: Rect): P2[] => [[r.x, r.z], [r.x + r.w, r.z], [r.x + r.w, r.z + r.d], [r.x, r.z + r.d]];
const shrink = (r: Rect, k: number, kz = k): Rect => ({ x: r.x + (r.w * (1 - k)) / 2, z: r.z + (r.d * (1 - kz)) / 2, w: r.w * k, d: r.d * kz });
const grow = (r: Rect, m: number): Rect => ({ x: r.x - m, z: r.z - m, w: r.w + m * 2, d: r.d + m * 2 });
const middle = (p: P2[]): P2 => [p.reduce((s, v) => s + v[0], 0) / p.length, p.reduce((s, v) => s + v[1], 0) / p.length];
const toward = (p: P2, c: P2, m: number): P2 => {
  const [dx, dz] = [c[0] - p[0], c[1] - p[1]];
  return [p[0] + Math.sign(dx) * Math.min(m, Math.abs(dx)), p[1] + Math.sign(dz) * Math.min(m, Math.abs(dz))];
};
// A rectangle with its corners cut (steps 1) or rounded (steps 3).
function eased(r: Rect, c: number, steps: number): P2[] {
  const out: P2[] = [];
  const corners: Tint[] = [
    [r.x + c, r.z + c, Math.PI],
    [r.x + r.w - c, r.z + c, Math.PI * 1.5],
    [r.x + r.w - c, r.z + r.d - c, 0],
    [r.x + c, r.z + r.d - c, Math.PI * 0.5],
  ];
  for (const [x, z, a] of corners)
    for (let k = 0; k <= steps; k++) {
      const t = a + (k / steps) * (Math.PI / 2);
      out.push([x + Math.cos(t) * c, z + Math.sin(t) * c]);
    }
  return out;
}

const ROOFS = ["#4a4a4c", "#6a6865", "#3b3c3f", "#7d7972", "#54504c"].map(bytes);
const METAL = bytes("#a7a49c");
const DARK = bytes("#4b4a48");
const SOIL = ROOFS[0];
const LAWN = bytes("#5d7244");
const pick = <T,>(from: T[], rng: () => number) => from[Math.floor(rng() * from.length)];
const shift = (r: Rect, x: number, z: number): Rect => ({ ...r, x: r.x + x, z: r.z + z });
const quarter = (p: P2[], c: P2, turn: number, k: number): P2[] => {
  const [cos, sin] = [Math.cos(turn) * k, Math.sin(turn) * k];
  return p.map(([x, z]) => [c[0] + (x - c[0]) * cos - (z - c[1]) * sin, c[1] + (x - c[0]) * sin + (z - c[1]) * cos]);
};

// Air handling, tanks and stair heads: what a roof looks like from above.
function plant(b: Builder, r: Rect, y: number, s: Site, rng: () => number) {
  const area = r.w * r.d;
  if (area < 0.02) return;
  if (rng() < 0.62) {
    const core = shrink(r, 0.28 + rng() * 0.2, 0.28 + rng() * 0.2);
    const h = 0.022 + rng() * 0.022;
    b.prism(rect(core), y, y + h, s, MAT.metal, MAT.roof, METAL, ROOFS[Math.floor(rng() * 5)]);
  }
  const n = Math.min(6, Math.floor(area * 26 * (0.4 + rng())));
  for (let i = 0; i < n; i++) {
    const w = 0.02 + rng() * 0.026;
    const d = 0.02 + rng() * 0.026;
    const x = r.x + 0.02 + rng() * Math.max(0, r.w - 0.04 - w);
    const z = r.z + 0.02 + rng() * Math.max(0, r.d - 0.04 - d);
    b.prism(rect({ x, z, w, d }), y, y + 0.012 + rng() * 0.014, s, MAT.metal, MAT.metal, METAL);
  }
}

function roof(b: Builder, r: Rect, poly: P2[], y: number, s: Site, st: Style, rng: () => number, busy = true) {
  const top = r.w * r.d > 0.05 ? pick(st.tops, rng) : "plain";
  b.deck(poly, y, s, top === "garden" ? MAT.planted : top === "solar" ? MAT.solar : MAT.roof, ROOFS[Math.floor(rng() * 5)], bytes(st.trim));
  const inner = shrink(r, 0.62, 0.62);
  if (top === "skylight") {
    b.prism(rect(inner), y, y + 0.012, s, MAT.plain, MAT.skylight, DARK);
  } else if (top === "deck" || top === "pool") {
    b.flat(rect(shrink(r, 0.78)), y + 0.003, s, MAT.timber, SOIL);
    if (top === "pool") b.prism(rect(shift(shrink(r, 0.5, 0.3), 0, r.d * 0.1)), y, y + 0.007, s, MAT.plain, MAT.pool, bytes("#cfc8ba"));
    else b.prism(rect(shift(shrink(r, 0.16, 0.5), r.w * 0.24, 0)), y, y + 0.012, s, MAT.plain, MAT.planted, SOIL);
  } else if (busy && top === "plain") plant(b, shrink(r, 0.84), y, s, rng);
}

function mast(b: Builder, x: number, z: number, y: number, h: number, s: Site) {
  b.prism(rect({ x: x - 0.008, z: z - 0.008, w: 0.016, d: 0.016 }), y, y + h * 0.55, s, MAT.plain, null, METAL);
  b.prism(rect({ x: x - 0.004, z: z - 0.004, w: 0.008, d: 0.008 }), y + h * 0.55, y + h, s, MAT.plain, null, METAL);
  b.prism(rect({ x: x - 0.008, z: z - 0.008, w: 0.016, d: 0.016 }), y + h, y + h + 0.014, s, MAT.beacon, MAT.beacon, METAL);
}

// A pitched roof along the longer side, or a barrel vault.
function ridge(b: Builder, r: Rect, y: number, up: number, s: Site, tint: Tint, wall: Tint, round: boolean) {
  const wide = r.w >= r.d;
  const steps = round ? 7 : 2;
  const at = (u: number, k: number): Tint => {
    const t = k / steps;
    const h = round ? Math.sin(t * Math.PI) * up : (1 - Math.abs(t - 0.5) * 2) * up;
    const v = round ? 0.5 - Math.cos(t * Math.PI) / 2 : t;
    return wide ? [r.x + u * r.w, y + h, r.z + v * r.d] : [r.x + v * r.w, y + h, r.z + u * r.d];
  };
  for (let k = 0; k < steps; k++) {
    const [p, q, u, v] = [at(0, k), at(1, k), at(1, k + 1), at(0, k + 1)];
    if (wide) b.quad(p, v, u, q, s, MAT.sheet, tint);
    else b.quad(p, q, u, v, s, MAT.sheet, tint);
    for (const e of [0, 1]) {
      const [c, d, base] = [at(e, k), at(e, k + 1), at(e, 0)];
      if (k === 0) continue;
      if ((e === 0) === wide) b.tri(base, c, d, s, MAT.plain, wall);
      else b.tri(base, d, c, s, MAT.plain, wall);
    }
  }
}

type Make = { b: Builder; s: Site; st: Style; rng: () => number; tint: Tint; trim: Tint };

// Boxes set on one another, each a little out of line, with a lit storey drawn back between them.
function stacked({ b, s, st, rng, tint }: Make, q: Rect, from: number, f: number, n: number) {
  const reach = Math.min(q.w, q.d) * 0.13;
  let y = from;
  for (let i = 0; i < n; i++) {
    const last = i === n - 1;
    const to = last ? f : Math.min(f - 2, Math.round(from + ((f - from) * (i + 1)) / n + (rng() - 0.5) * 1.5));
    if (to - y < 2) continue;
    const box = shift(shrink(q, 0.87 - i * 0.02), (rng() - 0.5) * reach, (rng() - 0.5) * reach);
    if (i) b.prism(rect(shrink(box, 0.8)), y * FLOOR, (y + 1) * FLOOR, s, MAT.lantern, null, tint);
    const low = (i ? y + 1 : y) * FLOOR;
    if (i) b.flat(rect(box), low, s, MAT.plain, DARK, true);
    b.prism(rect(box), low, to * FLOOR, s, MAT.glass, null, tint);
    if (last) roof(b, box, rect(box), to * FLOOR, s, st, rng);
    else b.deck(rect(box), to * FLOOR, s, i % 2 ? MAT.planted : MAT.roof, SOIL, bytes(st.trim), 0.008);
    y = to;
  }
}

const MIDS: Record<Mid, (m: Make, r: Rect, f: number) => void> = {
  block({ b, s, st, rng, tint, trim }, r, f) {
    const H = f * FLOOR;
    if (f > 6 && rng() < 0.55) {
      // the top floors step back behind a terrace
      const back = shrink(r, 0.8);
      b.prism(rect(r), 0, H - FLOOR * 2, s, MAT.glass, null, tint);
      b.deck(rect(r), H - FLOOR * 2, s, MAT.planted, SOIL, trim, 0.01);
      b.prism(rect(back), H - FLOOR * 2, H, s, MAT.glass, null, tint);
      return roof(b, back, rect(back), H, s, st, rng);
    }
    b.prism(rect(r), 0, H, s, MAT.glass, null, tint);
    roof(b, r, rect(r), H, s, st, rng);
  },
  pair(m, r, f) {
    // two volumes side by side, one lower
    const { b, s, st, rng, tint } = m;
    if (Math.max(r.w, r.d) < 0.3) return MIDS.block(m, r, f);
    const low = Math.max(2, Math.round(f * (0.5 + rng() * 0.25)));
    const cut = 0.42 + rng() * 0.16;
    const wide = r.w >= r.d;
    const a = wide ? { ...r, w: r.w * cut } : { ...r, d: r.d * cut };
    const c = wide ? { ...r, x: r.x + r.w * cut, w: r.w * (1 - cut) } : { ...r, z: r.z + r.d * cut, d: r.d * (1 - cut) };
    const [tall, lower] = rng() < 0.5 ? [a, c] : [c, a];
    for (const [q, n] of [[tall, f], [lower, low]] as const) {
      b.prism(rect(q), 0, n * FLOOR, s, MAT.glass, null, tint);
      roof(b, q, rect(q), n * FLOOR, s, st, rng);
    }
  },
  soft({ b, s, st, rng, tint }, r, f) {
    const poly = eased(r, Math.min(r.w, r.d) * 0.34, 4);
    b.prism(poly, 0, f * FLOOR, s, MAT.glass, null, tint);
    roof(b, shrink(r, 0.8), poly, f * FLOOR, s, st, rng);
  },
  terrace({ b, s, st, rng, tint, trim }, r, f) {
    // every other storey draws back from one side and plants what it leaves
    const wide = r.w >= r.d;
    const dir = rng() < 0.5;
    const steps = Math.min(5, Math.max(2, Math.floor(f / 2)));
    for (let i = 0; i < steps; i++) {
      const k = 1 - (i / steps) * 0.62;
      const q: Rect = wide ? { ...r, x: dir ? r.x + r.w * (1 - k) : r.x, w: r.w * k } : { ...r, z: dir ? r.z + r.d * (1 - k) : r.z, d: r.d * k };
      const [y0, y1] = [Math.round((f * i) / steps) * FLOOR, Math.round((f * (i + 1)) / steps) * FLOOR];
      b.prism(rect(q), y0, y1, s, MAT.glass, null, tint);
      if (i === steps - 1) roof(b, q, rect(q), y1, s, st, rng);
      else b.deck(rect(q), y1, s, MAT.planted, SOIL, trim, 0.01);
    }
  },
  court(m, r, f) {
    // four wings round a garden
    const { b, s, tint, trim } = m;
    if (Math.min(r.w, r.d) < 0.32 || f > 9) return MIDS.block(m, r, f);
    const wing = 0.115;
    const [outer, inner] = [rect(r), rect(grow(r, -wing))];
    const H = f * FLOOR;
    b.prism(outer, 0, H, s, MAT.glass, null, tint);
    outer.forEach((p, i) => {
      const j = (i + 1) % 4;
      b.side(inner[j], inner[i], 0, H, s, MAT.glass, tint);
      b.flat([p, outer[j], inner[j], inner[i]], H, s, MAT.sheet, bytes(m.st.cap));
      b.side(p, outer[j], H, H + 0.008, s, MAT.plain, trim, 1);
    });
    b.flat(inner, 0.02, s, MAT.lawn, LAWN);
  },
  vault({ b, s, st, tint }, r, f) {
    const up = Math.min(0.09, Math.min(r.w, r.d) * 0.3);
    b.prism(rect(r), 0, f * FLOOR, s, MAT.glass, null, tint);
    ridge(b, r, f * FLOOR, up, s, bytes(st.trim), tint, true);
  },
  gable({ b, s, st, tint, trim }, r, f) {
    const up = Math.min(0.1, Math.min(r.w, r.d) * 0.34);
    b.prism(rect(r), 0, f * FLOOR, s, MAT.glass, null, tint);
    b.prism(rect(grow(r, 0.006)), f * FLOOR - 0.006, f * FLOOR, s, MAT.plain, null, trim);
    ridge(b, grow(r, 0.006), f * FLOOR, up, s, bytes(st.cap), tint, false);
  },
  stack: (m, r, f) => (f < 7 ? MIDS.block(m, r, f) : stacked(m, r, 0, f, f > 11 ? 3 : 2)),
};

const TALLS: Record<Tall, (m: Make, q: Rect, from: number, f: number) => void> = {
  // a shaft that draws in once, with a lit glass storey under its flat cap
  lantern({ b, s, st, rng, tint, trim }, q, from, f) {
    const H = f * FLOOR;
    const cut = rng() < 0.5 ? 0 : 0.14;
    const shape = (r: Rect) => (cut ? eased(r, Math.min(r.w, r.d) * cut, 1) : rect(r));
    const step = f > 34 && rng() < 0.7 ? Math.round(f * (0.6 + rng() * 0.2)) : 0;
    if (step) {
      b.prism(shape(q), from * FLOOR, step * FLOOR, s, MAT.glass, null, tint);
      b.deck(shape(q), step * FLOOR, s, MAT.planted, SOIL, trim, 0.01);
      q = shrink(q, 0.8);
    }
    const lamp = f > 30 ? 4 : 2;
    b.prism(shape(q), Math.max(step, from) * FLOOR, H - lamp * FLOOR, s, MAT.glass, null, tint);
    b.prism(shape(shrink(q, 0.88)), H - lamp * FLOOR, H - 0.014, s, MAT.lantern, null, tint);
    b.flat(shape(shrink(q, 1)), H - 0.014, s, MAT.plain, trim, true);
    b.prism(shape(q), H - 0.014, H, s, MAT.plain, null, bytes(st.cap));
    roof(b, shrink(q, 0.94), shape(q), H, s, st, rng);
    if (f > 58) mast(b, q.x + q.w / 2, q.z + q.d / 2, H, 0.22 + rng() * 0.22, s);
  },
  // cut off at an angle
  slice({ b, s, st, rng, tint, trim }, q, from, f) {
    const H = f * FLOOR;
    const along = q.w >= q.d;
    const rise = Math.min(0.5, (along ? q.w : q.d) * (0.8 + rng() * 0.7), (f - from) * FLOOR * 0.35);
    const flip = rng() < 0.5;
    const y = ([x, z]: P2) => {
      const t = along ? (x - q.x) / q.w : (z - q.z) / q.d;
      return H - rise * (flip ? t : 1 - t);
    };
    const poly = rect(q);
    poly.forEach((p, i) => {
      const n = poly[(i + 1) % 4];
      b.side(p, n, from * FLOOR, y(p), s, MAT.glass, tint, undefined, undefined, y(n));
    });
    // the slope is folded metal inside a raised edge, with a band of glass near the top; t runs up it and c across
    const at = (t: number, c: number, up: number): Tint => {
      const k = flip ? 1 - t : t;
      const p: P2 = along ? [q.x + k * q.w, q.z + c * q.d] : [q.x + c * q.w, q.z + k * q.d];
      return [p[0], y(p) + up, p[1]];
    };
    const patch = (t0: number, t1: number, c0: number, c1: number, up: number, mat: Mat, color: Tint) => {
      const p = [at(t0, c0, up), at(t0, c1, up), at(t1, c1, up), at(t1, c0, up)] as const;
      if (along !== flip) b.quad(p[0], p[1], p[2], p[3], s, mat, color);
      else b.quad(p[3], p[2], p[1], p[0], s, mat, color);
    };
    const [mt, mc] = [0.02 / (along ? q.w : q.d), 0.02 / (along ? q.d : q.w)];
    const metal = tone(st.cap, "#3f3c38", 0.55);
    patch(0, 0.56, 0, 1, 0, MAT.sheet, metal);
    patch(0.56, 0.8, 0, 1, 0, MAT.skylight, metal);
    patch(0.8, 1, 0, 1, 0, MAT.sheet, metal);
    for (const [t0, t1, c0, c1] of [[0, mt, 0, 1], [1 - mt, 1, 0, 1], [mt, 1 - mt, 0, mc], [mt, 1 - mt, 1 - mc, 1], [0.56 - mt / 2, 0.56, mc, 1 - mc], [0.8, 0.8 + mt / 2, mc, 1 - mc]]) {
      const up = 0.014;
      patch(t0, t1, c0, c1, up, MAT.plain, trim);
      const ring = [at(t0, c0, 0), at(t0, c1, 0), at(t1, c1, 0), at(t1, c0, 0)];
      ring.forEach((p, i) => {
        const n = ring[(i + 1) % 4];
        const [a, c] = along !== flip ? [p, n] : [n, p];
        b.quad(a, c, [c[0], c[1] + up, c[2]], [a[0], a[1] + up, a[2]], s, MAT.plain, trim);
      });
    }
  },
  // turning as it climbs
  twist({ b, s, st, rng, tint }, q, from, f) {
    const n = Math.max(8, Math.round((f - from) / 2.5));
    const turn = (0.55 + rng() * 0.5) * (rng() < 0.5 ? -1 : 1);
    const base = eased(shrink(q, 0.9), Math.min(q.w, q.d) * 0.16, 2);
    const c = middle(base);
    const rings = Array.from({ length: n + 1 }, (_, i) => quarter(base, c, (turn * i) / n, 1 - 0.14 * (i / n)));
    const ys = rings.map((_, i) => (from + ((f - from) * i) / n) * FLOOR);
    b.loft(rings, ys, s, MAT.glass, tint);
    b.deck(rings[n], f * FLOOR, s, MAT.roof, ROOFS[2], bytes(st.cap));
    b.prism(quarter(rect(shrink(q, 0.34)), c, turn, 1), f * FLOOR, f * FLOOR + 0.05, s, MAT.lantern, MAT.roof, tint, ROOFS[2]);
  },
  stack: (m, q, from, f) => stacked(m, grow(q, Math.min(q.w, q.d) * 0.05), from, f, Math.min(6, Math.max(3, Math.round((f - from) / 10)))),
  // round corners, a sky garden part of the way up
  soft({ b, s, st, rng, tint, trim }, q, from, f) {
    const shape = (r: Rect) => eased(r, Math.min(r.w, r.d) * 0.36, 5);
    const gap = f > 24 ? Math.round(from + (f - from) * (0.5 + rng() * 0.24)) : 0;
    if (gap) {
      b.prism(shape(q), from * FLOOR, gap * FLOOR, s, MAT.glass, null, tint);
      b.deck(shape(q), gap * FLOOR, s, MAT.planted, SOIL, trim, 0.008);
      b.prism(shape(shrink(q, 0.72)), gap * FLOOR, (gap + 2) * FLOOR, s, MAT.lantern, null, tint);
      b.flat(shape(q), (gap + 2) * FLOOR, s, MAT.plain, trim, true);
    }
    b.prism(shape(q), (gap ? gap + 2 : from) * FLOOR, f * FLOOR, s, MAT.glass, null, tint);
    roof(b, shrink(q, 0.72), shape(q), f * FLOOR, s, st, rng);
    if (f > 58) mast(b, q.x + q.w / 2, q.z + q.d / 2, f * FLOOR, 0.24, s);
  },
};

function glass(m: Make, r: Rect, f: number) {
  const { b, s, st, rng, tint, trim } = m;
  const H = f * FLOOR;
  const small = Math.min(r.w, r.d);
  if (f <= 3) {
    // a pavilion in its own garden, under one thin roof
    b.flat(rect(r), 0.0135, s, MAT.lawn, LAWN);
    const q = shift(shrink(r, 0.74 + rng() * 0.1, 0.74 + rng() * 0.1), (rng() - 0.5) * r.w * 0.12, (rng() - 0.5) * r.d * 0.12);
    if (st.mid.includes("vault") || st.mid.includes("gable")) return MIDS[st.mid.includes("vault") ? "vault" : "gable"](m, q, f);
    const soft = st.mid.includes("soft");
    const shape = (k: number) => (soft ? eased(shrink(q, k), Math.min(q.w, q.d) * 0.3 * k, 3) : rect(shrink(q, k)));
    b.prism(shape(0.9), 0, H - 0.007, s, MAT.glass, null, tint);
    b.prism(shape(1), H - 0.007, H + 0.005, s, MAT.plain, rng() < 0.4 ? MAT.planted : MAT.roof, trim, ROOFS[Math.floor(rng() * 5)]);
    if (rng() < 0.5) b.prism(rect(shrink(q, 0.46)), H + 0.005, H + 0.016, s, MAT.plain, MAT.skylight, DARK);
    return;
  }
  if (f <= 15 || small < 0.17) return MIDS[pick(st.mid, rng)](m, r, f);
  // a tower on its podium
  const pod = 2 + Math.floor(rng() * 3);
  b.prism(rect(r), 0, pod * FLOOR, s, MAT.glass, null, tint);
  b.deck(rect(r), pod * FLOOR, s, rng() < 0.7 ? MAT.planted : MAT.timber, SOIL, trim, 0.01);
  const lean = 0.74 + rng() * 0.12;
  let foot = shrink(r, lean, lean);
  const ratio = foot.w / foot.d;
  if (ratio > 1.7) foot = shrink(foot, 1.7 / ratio, 1);
  if (ratio < 1 / 1.7) foot = shrink(foot, 1, 1.7 * ratio);
  TALLS[pick(st.tall, rng)](m, foot, pod, f);
}

function stone({ b, s, st, rng, trim }: Make, r: Rect, f: number, brick = false) {
  const tint = bytes(brick ? pick(BRICK, rng) : pick(st.stone, rng));
  const cap = bytes(st.cap);
  const mat = brick ? MAT.brick : MAT.stone;
  const ledge = (q: Rect, y: number) => b.prism(rect(grow(q, 0.007)), y - 0.009, y, s, MAT.plain, null, trim);
  const tank = (q: Rect, y: number) => {
    const x = q.x + q.w * (0.25 + rng() * 0.5);
    const z = q.z + q.d * (0.25 + rng() * 0.5);
    b.drum(x, z, 0.02, y + 0.012, y + 0.05, s, MAT.plain, MAT.plain, bytes("#6b4a35"), undefined, 10);
  };
  if (f <= 7) {
    b.prism(rect(r), 0, f * FLOOR, s, mat, null, tint);
    ledge(r, f * FLOOR);
    if (f > 2 && rng() < 0.34) return ridge(b, r, f * FLOOR, Math.min(0.08, Math.min(r.w, r.d) * 0.28), s, brick ? ROOFS[1] : cap, tint, false);
    roof(b, r, rect(r), f * FLOOR, s, st, rng);
    if (f > 3 && rng() < 0.4) tank(shrink(r, 0.7), f * FLOOR);
    return;
  }
  // each tier stands back from the one below, as the old zoning rules asked
  const tiers = f > 40 ? [0.46, 0.74, 0.9, 1] : f > 16 ? [0.6, 0.86, 1] : [0.72, 1];
  let foot = r;
  let from = 0;
  tiers.forEach((t, i) => {
    const to = Math.round(f * t);
    if (to <= from) return;
    b.prism(rect(foot), from * FLOOR, to * FLOOR, s, mat, null, tint);
    // corner piers that run a little past the ledge
    if (f > 16) for (const [x, z] of rect(shrink(foot, 1 - 0.012 / foot.w, 1 - 0.012 / foot.d))) b.prism(rect({ x: x - 0.012, z: z - 0.012, w: 0.024, d: 0.024 }), from * FLOOR, to * FLOOR + 0.022, s, MAT.plain, MAT.plain, trim);
    ledge(foot, to * FLOOR);
    if (i < tiers.length - 1) b.deck(rect(foot), to * FLOOR, s, rng() < 0.4 ? MAT.planted : MAT.roof, ROOFS[1], trim, 0.01);
    else if (f > 24) {
      // a stepped crown and a metal roof
      const [y, small] = [to * FLOOR, Math.min(foot.w, foot.d)];
      b.deck(rect(foot), y, s, MAT.roof, ROOFS[1], trim, 0.012);
      b.prism(rect(shrink(foot, 0.76)), y, y + 0.05, s, MAT.lantern, MAT.plain, tint, trim);
      b.prism(rect(shrink(foot, 0.58)), y + 0.05, y + 0.09, s, MAT.plain, MAT.plain, trim);
      const top = rect(shrink(foot, 0.62));
      const c = middle(top);
      const tip: Tint = [c[0], y + 0.09 + small * (0.55 + rng() * 0.5), c[1]];
      top.forEach((p, k) => {
        const n = top[(k + 1) % 4];
        b.tri([n[0], y + 0.09, n[1]], [p[0], y + 0.09, p[1]], tip, s, MAT.sheet, cap);
      });
      if (f > 58) mast(b, c[0], c[1], tip[1] - 0.03, 0.24 + rng() * 0.2, s);
    } else {
      roof(b, foot, rect(foot), to * FLOOR, s, st, rng);
      if (rng() < 0.5) tank(shrink(foot, 0.6), to * FLOOR);
    }
    foot = shrink(foot, 0.8 + rng() * 0.06);
    from = to;
  });
}

function round({ b, s, st, rng, trim }: Make, r: Rect, f: number) {
  const tint = bytes(pick(st.stone, rng));
  const R = Math.min(r.w, r.d) / 2;
  const [x, z] = [r.x + r.w / 2, r.z + r.d / 2];
  const pod = f > 8 ? 2 : 1;
  b.prism(rect(r), 0, pod * FLOOR, s, MAT.stone, null, tint);
  b.deck(rect(r), pod * FLOOR, s, MAT.planted, SOIL, trim, 0.01);
  const H = f * FLOOR;
  b.drum(x, z, R * 0.86, pod * FLOOR, H, s, MAT.ribbon, MAT.roof, tint, ROOFS[3]);
  b.drum(x, z, R * 0.89, H - 0.01, H + 0.006, s, MAT.plain, MAT.roof, trim, ROOFS[3]);
  if (f > 3) {
    b.drum(x, z, R * 0.6, H, H + 0.03, s, MAT.lantern, null, tint, undefined, 20);
    b.dome(x, z, R * 0.66, H + 0.03, R * 0.34, s, MAT.sheet, bytes(st.cap));
  }
}

// Low sheds with a sawtooth roof.
function shed(m: Make, r: Rect, f: number) {
  const { b, s, rng } = m;
  if (f > 5) return stone(m, r, f, true);
  const tint = bytes(pick(BRICK, rng));
  const H = f * FLOOR;
  b.prism(rect(r), 0, H, s, MAT.brick, null, tint);
  const wide = r.w >= r.d;
  const len = wide ? r.w : r.d;
  const n = Math.max(2, Math.round(len / 0.09));
  const step = len / n;
  const up = 0.028;
  for (let i = 0; i < n; i++) {
    const at = (t: number, u: number, y: number): Tint => (wide ? [r.x + (i + t) * step, y, r.z + u * r.d] : [r.x + u * r.w, y, r.z + (i + t) * step]);
    const [a, c, d, e, g, h] = [at(0, 0, H), at(1, 0, H), at(1, 1, H), at(0, 1, H), at(1, 0, H + up), at(1, 1, H + up)];
    if (wide) {
      b.quad(a, e, h, g, s, MAT.roof, ROOFS[3]);
      b.quad(c, g, h, d, s, MAT.skylight, ROOFS[3]);
      b.tri(a, g, c, s, MAT.plain, tint);
      b.tri(e, d, h, s, MAT.plain, tint);
    } else {
      b.quad(a, g, h, e, s, MAT.roof, ROOFS[3]);
      b.quad(c, d, h, g, s, MAT.skylight, ROOFS[3]);
      b.tri(a, c, g, s, MAT.plain, tint);
      b.tri(e, h, d, s, MAT.plain, tint);
    }
  }
}

// `plain` leaves out setbacks and roof detail, for the miniature.
export function buildCity(plan: Plan, plain = false) {
  const b = new Builder();
  // the three tallest of each district are lit at the top
  const lit = new Set(plan.districts.flatMap((_, i) => plan.buildings.filter((x) => x.district === i).sort((p, q) => q.h - p.h).slice(0, 3).map((x) => x.file)));
  for (const x of plan.buildings) {
    const rng = mulberry32(x.file * 7919 + 13);
    const s: Site = { file: x.file, district: x.district, x: x.x + x.w / 2, z: x.z + x.d / 2, h: x.h, kind: x.kind, lit: lit.has(x.file) };
    const st = STYLES[x.district];
    const tint = bytes(pick(x.kind === 0 ? st.glass : x.kind === 4 ? BRICK : st.stone, rng));
    const m: Make = { b, s, st, rng, tint, trim: bytes(st.trim) };
    if (plain) b.prism(rect(shrink(x, 0.86)), 0, x.h, s, [MAT.glass, MAT.stone, MAT.ribbon, MAT.brick, MAT.brick][x.kind] as Mat, MAT.roof, tint, ROOFS[Math.floor(rng() * 5)]);
    else if (x.kind === 0) glass(m, x, x.floors);
    else if (x.kind === 1) stone(m, x, x.floors);
    else if (x.kind === 2) round(m, x, x.floors);
    else shed(m, x, x.floors);
  }
  return b.geometry();
}

// Stretches of a boulevard between its crossings.
function stretches(s: Street, all: Street[], margin = BOULEVARD / 2 + 0.03) {
  const vertical = s.x1 === s.x2;
  const [lo, hi] = vertical ? [Math.min(s.z1, s.z2), Math.max(s.z1, s.z2)] : [Math.min(s.x1, s.x2), Math.max(s.x1, s.x2)];
  const at = vertical ? s.x1 : s.z1;
  const cuts = all
    .filter((o) => o !== s && o.level === 0 && (o.x1 === o.x2) !== vertical)
    .filter((o) => (vertical ? Math.min(o.x1, o.x2) <= at + 0.4 && Math.max(o.x1, o.x2) >= at - 0.4 : Math.min(o.z1, o.z2) <= at + 0.4 && Math.max(o.z1, o.z2) >= at - 0.4))
    .map((o) => (vertical ? o.z1 : o.x1))
    .filter((c) => c > lo - 0.5 && c < hi + 0.5)
    .sort((a, c) => a - c);
  const out: [number, number][] = [];
  let from = lo;
  for (const c of cuts) {
    if (c - margin > from + 0.2) out.push([from, c - margin]);
    from = Math.max(from, c + margin);
  }
  if (hi > from + 0.2) out.push([from, hi]);
  return { vertical, at, runs: out };
}

// Everything at ground level that isn't a building: pavements, planted strips, lawns and road paint.
export function buildGround(plan: Plan) {
  const b = new Builder();
  const none: Site = { file: -1, district: 255, x: 0, z: 0, h: 0.02 };
  const pave = bytes("#74706a");
  const kerb = bytes("#85807a");
  const paint = bytes("#d8d2c4");
  const slab = (r: Rect, y: number, mat: Mat, tint: Tint, soft = 0.02) => {
    const poly = soft ? eased(r, soft, 1) : rect(r);
    b.prism(poly, 0, y, none, MAT.plain, null, kerb, undefined, 1);
    b.flat(poly, y, none, mat, tint);
  };
  const edge = CORE + 0.62;
  b.flat(rect({ x: -edge, z: -edge, w: edge * 2, d: edge * 2 }), 0.005, none, MAT.asphalt, bytes("#343437"));
  plan.blocks.forEach((r) => slab(r, 0.012, MAT.paving, tone("#74706a", STYLES[r.district].glass[0], 0.3), 0.03)); // paved in the district's own stone
  plan.plazas.forEach((p) => slab({ x: p.x - p.r - 0.12, z: p.z - p.r - 0.12, w: p.r * 2 + 0.24, d: p.r * 2 + 0.24 }, 0.012, MAT.paving, pave, 0.12));
  plan.gardens.forEach((g) => slab(g, 0.018, MAT.lawn, LAWN, 0.02));

  // the park: lawns, paths on its two axes, a pool, and a square for the tower
  slab(PARK, 0.012, MAT.lawn, LAWN, 0.06);
  const path = (r: Rect) => b.flat(rect(r), 0.0135, none, MAT.paving, pave);
  path({ x: TOWER.x - 0.07, z: PARK.z, w: 0.14, d: PARK.d });
  path({ x: PARK.x, z: TOWER.z - 0.07, w: PARK.w, d: 0.14 });
  path(grow(POOL, 0.22));
  b.drum(TOWER.x, TOWER.z, 1, 0, 0.0145, none, MAT.plain, MAT.paving, pave, undefined, 48);
  b.prism(rect(grow(POOL, 0.03)), 0, 0.02, none, MAT.plain, MAT.plain, kerb);
  b.flat(rect(POOL), 0.0215, none, MAT.water, kerb);

  const all = plan.streets.filter((s) => s.level === 0);
  const along = (vertical: boolean, at: number, lo: number, hi: number, off: number, w: number): Rect =>
    vertical ? { x: at + off - w / 2, z: lo, w, d: hi - lo } : { x: lo, z: at + off - w / 2, w: hi - lo, d: w };
  const mark = (r: Rect) => b.flat(rect(r), 0.0065, none, MAT.paint, paint);
  for (const s of all) {
    const { vertical, at, runs } = stretches(s, all);
    for (const [lo, hi] of runs) {
      slab(along(vertical, at, lo + 0.1, hi - 0.1, 0, 0.075), 0.012, MAT.lawn, LAWN, 0.03);
      for (const side of [-1, 1]) {
        for (let t = lo + 0.16; t < hi - 0.2; t += 0.17) mark(along(vertical, at, t, t + 0.075, side * 0.165, 0.007));
        // zebra crossings at both ends
        for (const [end, dir] of [[lo, 1], [hi, -1]] as const) {
          if (Math.abs(end) > CORE) continue;
          for (let k = 0; k < 6; k++) {
            const off = side * (0.062 + k * 0.042);
            mark(along(vertical, at, Math.min(end, end + dir * 0.075), Math.max(end, end + dir * 0.075), off, 0.02));
          }
        }
      }
    }
  }
  for (const s of plan.streets) {
    if (s.level === 0) continue;
    const vertical = s.x1 === s.x2;
    const [lo, hi] = vertical ? [s.z1, s.z2] : [s.x1, s.x2];
    if (s.width < 0.18) continue;
    for (let t = lo + 0.06; t < hi - 0.1; t += 0.13) mark(along(vertical, vertical ? s.x1 : s.z1, t, t + 0.055, 0, 0.005));
  }
  return b.geometry();
}

// The clock tower in the park. City.tsx draws its faces and keeps them on time.
export const CLOCK = { y: 2.66, r: 0.165, out: 0.222 };
export function buildTower() {
  const b = new Builder();
  const s: Site = { file: 9001, district: SITE, x: TOWER.x, z: TOWER.z, h: 3.9 };
  const tint = bytes("#cdb995");
  const trim = bytes("#e2d6bd");
  const copper = bytes("#6f8f7d");
  const sq = (w: number): Rect => ({ x: TOWER.x - w / 2, z: TOWER.z - w / 2, w, d: w });
  const course = (w: number, y: number, h = 0.022) => b.prism(rect(sq(w)), y, y + h, s, MAT.plain, MAT.plain, trim);
  b.prism(eased(sq(0.72), 0.04, 1), 0, 0.045, s, MAT.plain, MAT.paving, trim);
  b.prism(rect(sq(0.5)), 0.045, 0.52, s, MAT.stone, MAT.plain, tint, trim);
  course(0.54, 0.52);
  b.prism(rect(sq(0.36)), 0.54, 2.36, s, MAT.stone, MAT.plain, tint, trim);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.prism(rect({ x: TOWER.x + x * 0.175 - 0.03, z: TOWER.z + z * 0.175 - 0.03, w: 0.06, d: 0.06 }), 0.54, 2.38, s, MAT.plain, MAT.plain, trim);
  course(0.47, 2.36, 0.03);
  b.prism(rect(sq(0.44)), 2.39, 2.93, s, MAT.plain, MAT.plain, tint);
  course(0.5, 2.93, 0.03);
  b.prism(rect(sq(0.34)), 2.96, 3.16, s, MAT.ribbon, MAT.plain, trim);
  course(0.4, 3.16, 0.02);
  const y = 3.18;
  const top: Tint = [TOWER.x, 3.78, TOWER.z];
  const c = rect(sq(0.36));
  c.forEach((p, i) => {
    const q = c[(i + 1) % 4];
    b.tri([q[0], y, q[1]], [p[0], y, p[1]], top, s, MAT.plain, copper);
  });
  mast(b, TOWER.x, TOWER.z, 3.74, 0.26, s);
  return b.geometry();
}
