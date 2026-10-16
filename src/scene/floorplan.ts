// Seeded die floorplan. Recursive rectangle splits produce both the blocks (buildings)
// and the gaps between them, which become the trace network (streets).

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

type Rng = () => number;
type Rect = { x: number; z: number; w: number; d: number }; // x/z = min corner

export type Block = Rect & { h: number; kind: 0 | 1 | 2; district: number; seed: number };
export type Trace = { x1: number; z1: number; x2: number; z2: number; width: number; level: 0 | 1 };
export type Pad = { x: number; z: number; size: number };

export type Floorplan = {
  size: number;
  core: Rect;
  districts: Rect[];
  blocks: Block[];
  traces: Trace[];
  pads: Pad[];
};

export const DIE_SIZE = 24;
export const DIE_SEED = 2026; // the published layout; ?seed= overrides it in the scene for debugging
const PAD_MARGIN = 1.8; // band around the core reserved for the pad ring
const BUS_GAP = 0.55; // gap between districts (main buses)
const LOCAL_GAP = 0.16; // gap between blocks (local routing)

// Split a rect across its longer side, leaving a gap. Returns both halves and the gap's centre line.
function split(r: Rect, rng: Rng, gap: number, lo = 0.3, hi = 0.7) {
  const t = lo + rng() * (hi - lo);
  if (r.w >= r.d) {
    const cut = r.x + r.w * t;
    return {
      a: { x: r.x, z: r.z, w: cut - gap / 2 - r.x, d: r.d },
      b: { x: cut + gap / 2, z: r.z, w: r.x + r.w - cut - gap / 2, d: r.d },
      line: { x1: cut, z1: r.z, x2: cut, z2: r.z + r.d },
    };
  }
  const cut = r.z + r.d * t;
  return {
    a: { x: r.x, z: r.z, w: r.w, d: cut - gap / 2 - r.z },
    b: { x: r.x, z: cut + gap / 2, w: r.w, d: r.z + r.d - cut - gap / 2 },
    line: { x1: r.x, z1: cut, x2: r.x + r.w, z2: cut },
  };
}

export function generateFloorplan(seed: number, districtCount = 7): Floorplan {
  const rng = mulberry32(seed);
  const half = DIE_SIZE / 2;
  const core: Rect = { x: -half + PAD_MARGIN, z: -half + PAD_MARGIN, w: DIE_SIZE - PAD_MARGIN * 2, d: DIE_SIZE - PAD_MARGIN * 2 };
  const traces: Trace[] = [];

  // 1. Districts: keep splitting the largest region until there are enough.
  const districts: Rect[] = [core];
  while (districts.length < districtCount) {
    districts.sort((p, q) => q.w * q.d - p.w * p.d);
    const s = split(districts.shift()!, rng, BUS_GAP, 0.38, 0.62);
    districts.push(s.a, s.b);
    traces.push({ ...s.line, width: 0.22, level: 0 });
  }

  // 2. Blocks: subdivide each district; stop randomly so block sizes vary.
  const blocks: Block[] = [];
  const subdivide = (r: Rect, district: number, depth: number) => {
    const small = Math.min(r.w, r.d) < 1.1 || Math.max(r.w, r.d) < 1.6;
    if (small || depth > 7 || (depth > 2 && rng() < 0.18)) {
      blocks.push(makeBlock(r, district, rng));
      return;
    }
    const s = split(r, rng, LOCAL_GAP);
    traces.push({ ...s.line, width: 0.05, level: 1 });
    subdivide(s.a, district, depth + 1);
    subdivide(s.b, district, depth + 1);
  };
  districts.forEach((r, i) => subdivide(r, i, 0));

  // 3. Pad ring + seal ring around the die edge.
  const pads: Pad[] = [];
  const perSide = 18;
  const edge = half - PAD_MARGIN / 2;
  for (let i = 0; i < perSide; i++) {
    const t = -half + PAD_MARGIN + ((i + 0.5) / perSide) * (DIE_SIZE - PAD_MARGIN * 2);
    for (const [x, z] of [[t, -edge], [t, edge], [-edge, t], [edge, t]]) pads.push({ x, z, size: 0.55 });
  }
  const ring = half - 0.25;
  traces.push(
    { x1: -ring, z1: -ring, x2: ring, z2: -ring, width: 0.08, level: 0 },
    { x1: -ring, z1: ring, x2: ring, z2: ring, width: 0.08, level: 0 },
    { x1: -ring, z1: -ring, x2: -ring, z2: ring, width: 0.08, level: 0 },
    { x1: ring, z1: -ring, x2: ring, z2: ring, width: 0.08, level: 0 },
  );

  return { size: DIE_SIZE, core, districts, blocks, traces, pads };
}

// kind 0 = logic tower, 1 = SRAM macro (wide, flat, dense grid), 2 = low standard-cell slab
function makeBlock(r: Rect, district: number, rng: Rng): Block {
  const inset = 0.04;
  const area = r.w * r.d;
  const roll = rng();
  let kind: Block["kind"] = 2;
  let h = 0.12 + rng() * 0.25;
  if (area > 3 && roll < 0.45) {
    kind = 1;
    h = 0.18 + rng() * 0.15;
  } else if (roll < 0.55) {
    kind = 0;
    h = 0.6 + Math.pow(rng(), 2.2) * 3.4;
  }
  return { x: r.x + inset, z: r.z + inset, w: r.w - inset * 2, d: r.d - inset * 2, h, kind, district, seed: rng() };
}
