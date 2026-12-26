// The city plan. Every building is one source file, measured by scripts/city-data.mjs: a floor for every ten lines, its
// material from the language, its block from the folder, its district from the project. Eight districts stand in a ring
// around a park: the seven projects in the order you visit them, then this site. Pure data, shared by the 3D scene, the
// map in the corner and the page's own numbers.

import city from "@/content/city.json";

export type Rect = { x: number; z: number; w: number; d: number }; // x/z = the corner with the smallest values
// 0 TypeScript and JavaScript, 1 Python, 2 SQL, 3 stylesheets (laid out as gardens), 4 markup and scripts
type Kind = 0 | 1 | 2 | 3 | 4;
type SourceFile = { district: number; folder: string | null; kind: Kind; lines: number; name: string | null };
type Building = Rect & { file: number; district: number; kind: Kind; floors: number; h: number; seed: number; lot: Rect };
type Block = Rect & { district: number; folder: string | null };
// level: 0 boulevard, 1 street, 2 lane between two blocks
export type Street = { x1: number; z1: number; x2: number; z2: number; width: number; level: 0 | 1 | 2 };
// A round square on the outer edge of each district, with the project's object on it. `heading` points at the camera.
type Plaza = { x: number; z: number; r: number; district: number; heading: number };
type Tree = { x: number; z: number; r: number; seed: number };
type Lamp = { x: number; z: number };

export const DIE_SIZE = 24;
export const CORE = 10.2; // half the side of the built-up area
export const FLOOR = 0.038; // one storey
const LINES_PER_FLOOR = 10;
export const PLAZA_R = 1.52;
export const EXHIBIT_SCALE = 0.8;
export const BOULEVARD = 0.64;
export const SITE = 7; // the district of this website
export const PARK: Rect = { x: -5, z: -3.1, w: 8.36, d: 3.96 };
export const TOWER = { x: 0.9, z: -1.12 }; // the clock tower, at the end of the avenue
export const AVENUE_X = 0.9;

const PLAZA_CELL = PLAZA_R * 2 + 0.24;

const box = (x0: number, z0: number, x1: number, z1: number): Rect => ({ x: x0, z: z0, w: x1 - x0, d: z1 - z0 });
// Zoning, in the order of projects.ts, once around the park; `at` is where along its outer edge the plaza sits.
const ZONES: { rect: Rect; side: [number, number]; at: number; heading: number }[] = [
  { rect: box(-5, 1.5, 0.58, CORE), side: [0, 1], at: 0.5, heading: 90 }, // RecoverOps, front
  { rect: box(1.22, 1.5, CORE, CORE), side: [1, 1], at: 1, heading: 45 }, // VigileAI, front right corner
  { rect: box(4, -3.7, CORE, 0.86), side: [1, 0], at: 1, heading: 0 }, // ECHO, right
  { rect: box(4, -CORE, CORE, -4.34), side: [1, -1], at: 0, heading: -45 }, // MARK XLVII, back right corner
  { rect: box(-2.7, -CORE, 3.36, -3.74), side: [0, -1], at: 0.5, heading: -90 }, // NEXUS, back
  { rect: box(-CORE, -CORE, -3.34, -3.74), side: [-1, -1], at: 0, heading: -135 }, // Hughes, back left corner
  { rect: box(-CORE, -3.1, -5.64, 3.56), side: [-1, 0], at: 0.5, heading: -180 }, // PlacementIQ, left
  { rect: box(-CORE, 4.2, -5.64, CORE), side: [-1, 1], at: 1, heading: -225 }, // this site, front left corner
];
const RING = CORE + 0.3;
const line = (x1: number, z1: number, x2: number, z2: number): Street => ({ x1, z1, x2, z2, width: BOULEVARD, level: 0 });
const BOULEVARDS: Street[] = [
  line(AVENUE_X, 1.18, AVENUE_X, RING),
  line(-5.32, 1.18, RING, 1.18),
  line(-5.32, -3.42, -5.32, RING),
  line(-RING, 3.88, -5.32, 3.88),
  line(3.68, -RING, 3.68, 1.18),
  line(3.68, -4.02, RING, -4.02),
  line(-RING, -3.42, 3.68, -3.42),
  line(-3.02, -RING, -3.02, -3.42),
  line(-RING, RING, RING, RING),
  line(RING, RING, RING, -RING),
  line(RING, -RING, -RING, -RING),
  line(-RING, -RING, -RING, RING),
];

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const FILES: SourceFile[] = city.projects.flatMap((p, district) =>
  (p.files as [number, Kind, number, string?][]).map(([g, kind, lines, name]) => {
    const folder = p.folders[g];
    return { district, folder: typeof folder === "string" ? folder : null, kind, lines, name: name ?? null };
  }),
);

type DistrictFacts = { files: number; lines: number; tallest: SourceFile };
// What the page says about each district.
export const FACTS: DistrictFacts[] = city.projects.map((_, i) => {
  const mine = FILES.filter((f) => f.district === i);
  const towers = mine.filter((f) => f.kind !== 3);
  return { files: mine.length, lines: mine.reduce((s, f) => s + f.lines, 0), tallest: towers.reduce((a, b) => (b.lines > a.lines ? b : a)) };
});
export const TOTAL = {
  files: FACTS.slice(0, SITE).reduce((s, f) => s + f.files, 0),
  lines: FACTS.slice(0, SITE).reduce((s, f) => s + f.lines, 0),
};
// Lines of each kind of source file in the seven projects.
export const LINES = [0, 1, 2, 3, 4].map((kind) => FILES.reduce((s, f) => s + (f.kind === kind && f.district < SITE ? f.lines : 0), 0));
export const MEASURED = city.measured;

export type Plan = {
  districts: Rect[];
  blocks: Block[];
  buildings: Building[];
  gardens: Building[];
  streets: Street[];
  plazas: Plaza[];
  trees: Tree[];
  lamps: Lamp[];
};

type Item = { file: number; w: number; lines: number; folder: string };
const weight = (list: Item[]) => list.reduce((s, x) => s + x.w, 0);
const height = (list: Item[]) => list.reduce((s, x) => s + x.lines, 0) / list.length;
const centre = (r: Rect) => ({ x: r.x + r.w / 2, z: r.z + r.d / 2 });
const inset = (r: Rect, m: number): Rect => ({ x: r.x + m, z: r.z + m, w: r.w - m * 2, d: r.d - m * 2 });
const HUB = centre(PARK); // the skyline climbs toward the park

// Split a list of files over a rectangle, in proportion. The taller half goes on the side nearer the park, which is what
// gives the city one skyline instead of eight.
function split(list: Item[], r: Rect, gap: number, keepFolders: boolean) {
  const total = weight(list);
  let run = 0;
  let at = 1;
  let best = Infinity;
  for (let i = 1; i < list.length; i++) {
    run += list[i - 1].w;
    const cost = Math.abs(run / total - 0.5) + (keepFolders && list[i].folder === list[i - 1].folder ? 0.16 : 0);
    if (cost < best) [best, at] = [cost, i];
  }
  let [a, b] = [list.slice(0, at), list.slice(at)];
  const wide = r.w >= r.d;
  const c = centre(r);
  const lowIsInner = wide ? c.x > HUB.x : c.z > HUB.z;
  if (height(a) > height(b) !== lowIsInner) [a, b] = [b, a];
  const share = weight(a) / total;
  if (wide) {
    const cut = (r.w - gap) * share;
    const x = r.x + cut + gap / 2;
    return { a, b, ra: { ...r, w: cut }, rb: { ...r, x: r.x + cut + gap, w: r.w - cut - gap }, line: { x1: x, z1: r.z, x2: x, z2: r.z + r.d } };
  }
  const cut = (r.d - gap) * share;
  const z = r.z + cut + gap / 2;
  return { a, b, ra: { ...r, d: cut }, rb: { ...r, z: r.z + cut + gap, d: r.d - cut - gap }, line: { x1: r.x, z1: z, x2: r.x + r.w, z2: z } };
}

// Take the plaza out of its district. What's left is one to three rectangles, listed from the edge of the city inward.
function around(zone: (typeof ZONES)[number], gap: number) {
  const { rect: r, side: [sx, sz], at } = zone;
  const cell = { x: 0, z: 0, w: PLAZA_CELL, d: PLAZA_CELL };
  const along = (lo: number, len: number) => lo + (len - PLAZA_CELL) * at;
  cell.x = sx > 0 ? r.x + r.w - PLAZA_CELL : sx < 0 ? r.x : along(r.x, r.w);
  cell.z = sz > 0 ? r.z + r.d - PLAZA_CELL : sz < 0 ? r.z : along(r.z, r.d);
  const lines: Omit<Street, "width" | "level">[] = [];
  const rest: Rect[] = [];
  const push = (q: Rect) => q.w > 0.4 && q.d > 0.4 && rest.push(q);
  if (sz !== 0) {
    const z = sz > 0 ? cell.z - gap / 2 : cell.z + PLAZA_CELL + gap / 2;
    lines.push({ x1: r.x, z1: z, x2: r.x + r.w, z2: z });
    for (const [x0, x1] of [[r.x, cell.x - gap], [cell.x + PLAZA_CELL + gap, r.x + r.w]]) {
      push({ x: x0, z: cell.z, w: x1 - x0, d: PLAZA_CELL });
      if (x1 - x0 > 0.4) lines.push(x0 === r.x ? { x1: x1 + gap / 2, z1: cell.z, x2: x1 + gap / 2, z2: cell.z + PLAZA_CELL } : { x1: x0 - gap / 2, z1: cell.z, x2: x0 - gap / 2, z2: cell.z + PLAZA_CELL });
    }
    push(sz > 0 ? box(r.x, r.z, r.x + r.w, cell.z - gap) : box(r.x, cell.z + PLAZA_CELL + gap, r.x + r.w, r.z + r.d));
  } else {
    const x = sx > 0 ? cell.x - gap / 2 : cell.x + PLAZA_CELL + gap / 2;
    lines.push({ x1: x, z1: r.z, x2: x, z2: r.z + r.d });
    for (const [z0, z1] of [[r.z, cell.z - gap], [cell.z + PLAZA_CELL + gap, r.z + r.d]]) {
      push({ x: cell.x, z: z0, w: PLAZA_CELL, d: z1 - z0 });
      if (z1 - z0 > 0.4) lines.push(z0 === r.z ? { x1: cell.x, z1: z1 + gap / 2, x2: cell.x + PLAZA_CELL, z2: z1 + gap / 2 } : { x1: cell.x, z1: z0 - gap / 2, x2: cell.x + PLAZA_CELL, z2: z0 - gap / 2 });
    }
    push(sx > 0 ? box(r.x, r.z, cell.x - gap, r.z + r.d) : box(cell.x + PLAZA_CELL + gap, r.z, r.x + r.w, r.z + r.d));
  }
  return { cell, rest, lines };
}

export function drawPlan(): Plan {
  const rng = mulberry32(2026);
  const blocks: Block[] = [];
  const buildings: Building[] = [];
  const gardens: Building[] = [];
  const streets: Street[] = [...BOULEVARDS];
  const plazas: Plaza[] = [];

  const plot = (district: number, x: Item, lot: Rect) => {
    const f = FILES[x.file];
    const seed = rng();
    const floors = Math.max(1, Math.round(f.lines / LINES_PER_FLOOR));
    const b = { ...inset(lot, 0.012), file: x.file, district, kind: f.kind, floors, h: floors * FLOOR, seed, lot };
    (f.kind === 3 ? gardens : buildings).push(b);
  };
  const fill = (district: number, list: Item[], r: Rect) => {
    if (list.length === 1) return plot(district, list[0], r);
    const s = split(list, r, 0, false);
    fill(district, s.a, s.ra);
    fill(district, s.b, s.rb);
  };
  const divide = (district: number, list: Item[], r: Rect) => {
    if (list.length < 2 || Math.max(r.w, r.d) < 1.5) {
      blocks.push({ ...r, district, folder: list[0].folder });
      return fill(district, [...list].sort((a, b) => b.w - a.w), inset(r, 0.05));
    }
    const gap = Math.min(0.26, 0.1 + Math.max(r.w, r.d) * 0.034);
    const s = split(list, r, gap, true);
    streets.push({ ...s.line, width: gap, level: gap > 0.2 ? 1 : 2 });
    divide(district, s.a, s.ra);
    divide(district, s.b, s.rb);
  };

  ZONES.forEach((zone, district) => {
    const gap = 0.24;
    const { cell, rest, lines } = around(zone, gap);
    const c = centre(cell);
    plazas.push({ ...c, r: PLAZA_R, district, heading: (zone.heading * Math.PI) / 180 });
    lines.forEach((l) => streets.push({ ...l, width: gap, level: 1 }));

    // Folders stay whole, the ones with the longest files toward the park.
    const items = FILES.map((f, file) => ({ file, lines: f.lines, folder: f.folder ?? `${f.kind}`, w: Math.sqrt(Math.min(900, Math.max(26, f.lines))) * (f.kind === 3 ? 1.5 : 1), d: f.district })).filter((x) => x.d === district);
    const folders = new Map<string, Item[]>();
    items.forEach((x) => folders.set(x.folder, [...(folders.get(x.folder) ?? []), x]));
    let queue = [...folders.values()].sort((a, b) => height(a) - height(b)).flatMap((l) => l.sort((a, b) => a.lines - b.lines));
    const area = rest.reduce((s, r) => s + r.w * r.d, 0);
    const total = weight(queue);
    rest.forEach((r, i) => {
      let take = queue.length;
      if (i < rest.length - 1) {
        const want = (total * r.w * r.d) / area;
        let run = 0;
        for (take = 0; take < queue.length - 1 && run + queue[take].w / 2 < want; take++) run += queue[take].w;
      }
      divide(district, queue.slice(0, Math.max(1, take)), r);
      queue = queue.slice(Math.max(1, take));
    });
  });

  return { districts: ZONES.map((z) => z.rect), blocks, buildings, gardens, streets, plazas, ...furnish(gardens, plazas, rng) };
}

// Street trees and lamps along the boulevards, a park round the clock tower, and gardens where the stylesheets are.
function furnish(gardens: Building[], plazas: Plaza[], rng: () => number) {
  const trees: Tree[] = [];
  const lamps: Lamp[] = [];
  const tree = (x: number, z: number, r = 0.045 + rng() * 0.03) => trees.push({ x, z, r, seed: rng() });
  const nearRoad = (x: number, z: number, skip: Street) => BOULEVARDS.some((s) => s !== skip && Math.abs(s.x1 === s.x2 ? x - s.x1 : z - s.z1) < BOULEVARD / 2 + 0.04 && (s.x1 === s.x2 ? z > Math.min(s.z1, s.z2) - 0.3 && z < Math.max(s.z1, s.z2) + 0.3 : x > Math.min(s.x1, s.x2) - 0.3 && x < Math.max(s.x1, s.x2) + 0.3));
  for (const s of BOULEVARDS) {
    const len = Math.hypot(s.x2 - s.x1, s.z2 - s.z1);
    const [ux, uz] = [(s.x2 - s.x1) / len, (s.z2 - s.z1) / len];
    for (let t = 0.22; t < len - 0.2; t += 0.21) {
      const n = Math.round(t / 0.21);
      const x = s.x1 + ux * t;
      const z = s.z1 + uz * t;
      if (nearRoad(x, z, s)) continue;
      if (n % 3) tree(x, z, 0.034 + rng() * 0.016); // the planted strip down the middle
      else for (const side of [-1, 1]) lamps.push({ x: x - uz * side * (BOULEVARD / 2 - 0.045), z: z + ux * side * (BOULEVARD / 2 - 0.045) });
    }
  }
  for (const p of plazas)
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + 0.16;
      const [x, z] = [p.x + Math.cos(a) * (PLAZA_R + 0.02), p.z + Math.sin(a) * (PLAZA_R + 0.02)];
      if (Math.abs(x - p.x) > PLAZA_R * 0.72 || Math.abs(z - p.z) > PLAZA_R * 0.72 || i % 2) lamps.push({ x, z });
    }
  for (const g of gardens) {
    const want = Math.max(3, Math.round(FILES[g.file].lines / 25)); // a tree for every 25 lines of styling
    const cols = Math.max(1, Math.round(Math.sqrt((want * g.w) / g.d)));
    const rows = Math.ceil(want / cols);
    for (let i = 0; i < want; i++) {
      const [c, r] = [i % cols, Math.floor(i / cols)];
      tree(g.x + ((c + 0.5 + (rng() - 0.5) * 0.35) * g.w) / cols, g.z + ((r + 0.5 + (rng() - 0.5) * 0.35) * g.d) / rows, Math.min(0.075, 0.42 * Math.min(g.w / cols, g.d / rows)));
    }
  }
  // the park: loose groves, clear of the tower's square, the pool and the paths
  for (let i = 0; i < 900 && trees.length < 1100; i++) {
    const x = PARK.x + 0.14 + rng() * (PARK.w - 0.28);
    const z = PARK.z + 0.14 + rng() * (PARK.d - 0.28);
    if (inPool(x, z, 0.16) || Math.hypot(x - TOWER.x, z - TOWER.z) < 1.05 || onPath(x, z)) continue;
    const grove = Math.sin(x * 2.1 + 1) * Math.cos(z * 2.7) + 0.35;
    if (rng() < grove) tree(x, z, 0.05 + rng() * 0.05);
  }
  for (let i = 0; i < 24; i++) lamps.push({ x: POOL.x + ((i % 12) / 11) * POOL.w, z: i < 12 ? POOL.z - 0.1 : POOL.z + POOL.d + 0.1 });
  for (let i = 0; i < 12; i++) lamps.push({ x: TOWER.x + Math.cos((i / 12) * Math.PI * 2) * 0.92, z: TOWER.z + Math.sin((i / 12) * Math.PI * 2) * 0.92 });
  return { trees, lamps };
}

export const POOL: Rect = { x: -4.1, z: -1.52, w: 3.7, d: 0.8 };
const inPool = (x: number, z: number, m = 0) => x > POOL.x - m && x < POOL.x + POOL.w + m && z > POOL.z - m && z < POOL.z + POOL.d + m;
// Paths cross the park on its axes and run round the pool.
const onPath = (x: number, z: number) => Math.abs(x - TOWER.x) < 0.07 || Math.abs(z - TOWER.z) < 0.07 || (inPool(x, z, 0.24) && !inPool(x, z, 0.02));
