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

// Building kinds (shared with the shaders): 0 glass curtain-wall tower, 1 masonry / art-deco, 2 brick walk-up,
// 3 bond pad, 4 park, 5 supertall "pencil" tower, 6 sky bridge.
// A building footprint and its total height (camera + labels read these).
export type Block = Rect & { h: number; kind: Kind; district: number; seed: number };
// One box instance: a tier of a building, a park, a bridge. flags (bits): 1 Times Square billboards, 2 top tier
// (crown), 4 green roof, 8 solar roof, 16 rooftop pool, 32 vertical neon sign, 64 facade megascreen, 128 landmark.
// shape: 0 box, 1 round glass tower, 2 twisting tapered supertall. kind 9 = maglev pylon.
export type Kind = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 9;
export type Part = Rect & { y: number; h: number; kind: Kind; district: number; seed: number; flags: number; shape: 0 | 1 | 2 };
// Elevated maglev guideways (with trains) over the boulevards, and the drone swarms above each skyline.
export type Rail = { x1: number; z1: number; x2: number; z2: number; y: number };
// Landmark ornaments: neuron orbs, an arc reactor, a satellite dish, a shield dome, a landing deck.
export type Feature = {
  type: "orb" | "reactor" | "dish" | "dome" | "deck";
  x: number;
  y: number;
  z: number;
  r: number;
  district: number;
};
export type Landmark = { x: number; z: number; top: number; district: number };
export type Drone = { x: number; z: number; r: number; y: number; speed: number; phase: number; district: number };
// Antenna spires and rooftop water tanks (x/z = centre).
export type Spire = { x: number; z: number; r: number; y: number; h: number; district: number; seed: number };
export type Tank = { x: number; z: number; r: number; y: number; h: number; district: number };
// 3050: holographic halo rings floating around the tallest towers.
export type Halo = { x: number; z: number; r: number; y: number; district: number; seed: number };
// Searchlight beams from the landmark towers, and holographic screens standing on roofs.
export type Beam = { x: number; z: number; y: number; district: number; seed: number };
export type Screen = { x: number; z: number; y: number; w: number; h: number; angle: number; district: number; seed: number };
// Flying-traffic lanes above the avenues (3050).
export type Lane = { x1: number; z1: number; x2: number; z2: number; y: number };
// level: 0 boulevard (bus between districts) · 1 avenue / Broadway · 2 cross street
export type Trace = { x1: number; z1: number; x2: number; z2: number; width: number; level: 0 | 1 | 2 };
export type Pad = { x: number; z: number; size: number };

export type Floorplan = {
  size: number;
  core: Rect;
  districts: Rect[];
  blocks: Block[];
  parts: Part[];
  spires: Spire[];
  tanks: Tank[];
  halos: Halo[];
  beams: Beam[];
  screens: Screen[];
  rails: Rail[];
  drones: Drone[];
  features: Feature[];
  landmarks: Landmark[];
  lanes: Lane[];
  traces: Trace[];
  pads: Pad[];
};

export const DIE_SIZE = 24;
export const DIE_SEED = 2026; // the published layout; ?seed= overrides it in the scene for debugging
const PAD_MARGIN = 1.8; // band around the core reserved for the pad ring
const BUS_GAP = 0.55; // gap between districts (main buses)
// Manhattan grid: avenues run north-south far apart, cross streets run east-west close together.
const AVE_SPACING = 1.25;
const ST_SPACING = 0.46;
const AVE_W = 0.13;
const ST_W = 0.065;
const LOT_GAP = 0.012;
const MAX_H = 4.5; // the package lid hides everything below ~5
const MAX_TIP = 4.9;
const LANDMARK_H = 4.35; // each district's master tower
const REG_MAX = 3.4; // everything else stays clearly below it

// Per-district architecture, after the project: chance of art-deco, round, twisting towers and video walls.
const STYLE = [
  { deco: 0.3, round: 0.12, twist: 0.12, mega: 0.25 }, // RecoverOps: glass finance district
  { deco: 0.62, round: 0.08, twist: 0.04, mega: 0.08 }, // VigileAI: stone, fortress-like
  { deco: 0.18, round: 0.35, twist: 0.28, mega: 0.15 }, // ECHO: organic, curving towers
  { deco: 0.25, round: 0.28, twist: 0.12, mega: 0.2 }, // MARK XLVII: sleek Stark glass
  { deco: 0.2, round: 0.15, twist: 0.1, mega: 0.5 }, // NEXUS: video walls everywhere
  { deco: 0.3, round: 0.2, twist: 0.12, mega: 0.15 }, // Hughes: antenna farm
  { deco: 0.7, round: 0.05, twist: 0.0, mega: 0.08 }, // PlacementIQ: the old town where it started
];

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

// Evenly spaced grid lines across [start, start+len], as close to `target` apart as fits.
function gridLines(start: number, len: number, target: number) {
  const n = Math.max(1, Math.round(len / target));
  return Array.from({ length: n + 1 }, (_, i) => start + (len * i) / n);
}

const inside = (r: Rect, x: number, z: number) => x > r.x && x < r.x + r.w && z > r.z && z < r.z + r.d;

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

  // 2. Broadway: one diagonal cutting across the grid, and Times Square where it crosses midtown.
  const bw = {
    x1: core.x + core.w * (0.12 + rng() * 0.1),
    z1: core.z,
    x2: core.x + core.w * (0.62 + rng() * 0.1),
    z2: core.z + core.d,
  };
  const bLen = Math.hypot(bw.x2 - bw.x1, bw.z2 - bw.z1);
  const bn = { x: (bw.z2 - bw.z1) / bLen, z: -(bw.x2 - bw.x1) / bLen }; // unit normal
  const bDist = (x: number, z: number) => (x - bw.x1) * bn.x + (z - bw.z1) * bn.z;
  const times = { x: bw.x1 + (bw.x2 - bw.x1) * 0.42, z: bw.z1 + (bw.z2 - bw.z1) * 0.42 };
  // A lot survives only if it stays clear of Broadway's band.
  const clearOfBroadway = (r: Rect) => {
    const ds = [bDist(r.x, r.z), bDist(r.x + r.w, r.z), bDist(r.x, r.z + r.d), bDist(r.x + r.w, r.z + r.d)];
    const lo = Math.min(...ds);
    const hi = Math.max(...ds);
    return lo > 0.09 || hi < -0.09;
  };

  // 3. Central Park: a long rectangle of grid cells in the biggest district.
  const big = districts.reduce((m, r, i) => (r.w * r.d > districts[m].w * districts[m].d ? i : m), 0);
  const parks: Rect[] = []; // Central Park (Broadway skirts it)

  const blocks: Block[] = [];
  const parts: Part[] = [];
  const spires: Spire[] = [];
  const tanks: Tank[] = [];
  const halos: Halo[] = [];
  const beams: Beam[] = [];
  const screens: Screen[] = [];
  const rails: Rail[] = [];
  const drones: Drone[] = [];
  const features: Feature[] = [];
  const landmarks: Landmark[] = [];
  const lanes: Lane[] = [];
  const out = { blocks, parts, spires, tanks, halos };

  districts.forEach((r, di) => {
    const xs = gridLines(r.x, r.w, AVE_SPACING);
    const zs = gridLines(r.z, r.d, ST_SPACING);
    const cols = xs.length - 1;
    const rows = zs.length - 1;
    const size = Math.max(r.w, r.d);
    // Skyline: each district has its own cluster of towers (a midtown) with a seeded peak.
    const hub = { x: r.x + r.w * (0.3 + rng() * 0.4), z: r.z + r.d * (0.3 + rng() * 0.4) };
    const sigma = size * (0.22 + rng() * 0.1);
    const peak = Math.min(MAX_H, 1.9 + rng() * 1.2 + size * 0.1);
    const field = (x: number, z: number) =>
      Math.exp(-((x - hub.x) ** 2 + (z - hub.z) ** 2) / (sigma * sigma)) * 0.9 + 0.1 * rng();

    let parkCells: (c: number, row: number) => boolean = () => false;
    if (di === big && cols >= 3 && rows >= 6) {
      const c0 = Math.floor(cols / 2) - (cols > 4 ? 1 : 0);
      const c1 = c0 + (cols > 5 ? 1 : 0);
      const r0 = Math.floor(rows * 0.18);
      const r1 = Math.ceil(rows * 0.72);
      parkCells = (c, row) => c >= c0 && c <= c1 && row >= r0 && row < r1;
      const park = { x: xs[c0] + AVE_W / 2, z: zs[r0] + ST_W / 2, w: xs[c1 + 1] - xs[c0] - AVE_W, d: zs[r1] - zs[r0] - ST_W };
      parts.push({ ...park, y: 0, h: 0.025, kind: 4, district: di, seed: rng(), flags: 0, shape: 0 });
      parks.push(park);
    }

    // The landmark site: two blocks (and the street between them) nearest the skyline hub.
    let best = { c: 0, row: 0, d: Infinity };
    for (let c = 0; c < cols; c++)
      for (let row = 0; row + 1 < rows; row++) {
        if (parkCells(c, row) || parkCells(c, row + 1)) continue;
        const d = Math.hypot((xs[c] + xs[c + 1]) / 2 - hub.x, zs[row + 1] - hub.z);
        if (d < best.d) best = { c, row, d };
      }
    const siteCells = (c: number, row: number) => c === best.c && (row === best.row || row === best.row + 1);
    const site: Rect = {
      x: xs[best.c] + (best.c > 0 ? AVE_W / 2 : 0),
      z: zs[best.row] + (best.row > 0 ? ST_W / 2 : 0),
      w: 0,
      d: 0,
    };
    site.w = xs[best.c + 1] - (best.c + 1 < cols ? AVE_W / 2 : 0) - site.x;
    site.d = zs[best.row + 2] - (best.row + 2 < rows ? ST_W / 2 : 0) - site.z;
    parks.push(site); // Broadway bends around it too
    landmark(site, di, rng, { ...out, features, landmarks });
    const reserved = (c: number, row: number) => parkCells(c, row) || siteCells(c, row);

    // Avenues (full length) and cross streets (one segment per column, so the park can interrupt them).
    for (let c = 1; c < cols; c++) {
      traces.push({ x1: xs[c], z1: r.z, x2: xs[c], z2: r.z + r.d, width: AVE_W * 0.8, level: 1 });
      if (rng() < 0.45) lanes.push({ x1: xs[c], z1: r.z, x2: xs[c], z2: r.z + r.d, y: 1.3 + rng() * 2.6 });
    }
    for (let row = 1; row < rows; row++) {
      for (let c = 0; c < cols; c++) {
        if (reserved(c, row - 1) && reserved(c, row)) continue;
        const x1 = xs[c] + (c > 0 ? AVE_W / 2 : 0);
        const x2 = xs[c + 1] - (c + 1 < cols ? AVE_W / 2 : 0);
        traces.push({ x1, z1: zs[row], x2, z2: zs[row], width: ST_W * 0.8, level: 2 });
      }
    }
    if (rng() < 0.6) {
      const z = zs[Math.floor(rng() * rows)];
      lanes.push({ x1: r.x, z1: z, x2: r.x + r.w, z2: z, y: 2.2 + rng() * 2 });
    }

    for (let c = 0; c < cols; c++) {
      for (let row = 0; row < rows; row++) {
        if (reserved(c, row)) continue;
        const cell: Rect = {
          x: xs[c] + (c > 0 ? AVE_W / 2 : 0),
          z: zs[row] + (row > 0 ? ST_W / 2 : 0),
          w: 0,
          d: 0,
        };
        cell.w = xs[c + 1] - (c + 1 < cols ? AVE_W / 2 : 0) - cell.x;
        cell.d = zs[row + 1] - (row + 1 < rows ? ST_W / 2 : 0) - cell.z;
        const v = field(cell.x + cell.w / 2, cell.z + cell.d / 2);

        // Pocket parks (Bryant, Madison Square…).
        if (v < 0.5 && rng() < 0.025) {
          parts.push({ ...cell, y: 0, h: 0.025, kind: 4, district: di, seed: rng(), flags: 0, shape: 0 });
          continue;
        }
        // Lots along the block's long side; the core of the skyline sometimes takes a whole block.
        const lots: Rect[] = [];
        if (v > 0.55 && rng() < 0.3) lots.push(cell);
        else {
          const n = 2 + Math.floor(rng() * (v > 0.4 ? 3 : 5));
          const weights = Array.from({ length: n }, () => 0.5 + rng());
          const total = weights.reduce((p, q) => p + q, 0);
          let x = cell.x;
          weights.forEach((wt) => {
            const w = (cell.w * wt) / total;
            const lot = { x: x + LOT_GAP / 2, z: cell.z, w: w - LOT_GAP, d: cell.d };
            x += w;
            // low-rise blocks: row houses front and back
            if (v < 0.35 && rng() < 0.55) {
              const hd = lot.d / 2;
              lots.push({ ...lot, d: hd - LOT_GAP / 2 }, { ...lot, z: lot.z + hd + LOT_GAP / 2, d: hd - LOT_GAP / 2 });
            } else lots.push(lot);
          });
        }

        let prev: { x2: number; h: number; z: number; d: number } | null = null;
        for (const lot of lots) {
          if (!clearOfBroadway(lot)) {
            prev = null;
            continue;
          }
          const billboard = Math.hypot(lot.x + lot.w / 2 - times.x, lot.z + lot.d / 2 - times.z) < 1.1 ? 1 : 0;
          const shaft = building(lot, v, Math.min(peak, REG_MAX), di, billboard, rng, out);
          // 3050: glass sky bridges between neighbouring towers.
          if (prev && shaft && prev.h > 1.3 && shaft.h > 1.3 && rng() < 0.4) {
            const y = Math.min(prev.h, shaft.h) * (0.45 + rng() * 0.35);
            const zc = Math.max(prev.z, shaft.z);
            const d = Math.min(prev.z + prev.d, shaft.z + shaft.d) - zc;
            if (d > 0.04 && shaft.x - prev.x2 > 0.01) {
              const bd = Math.min(0.06, d * 0.5);
              parts.push({ x: prev.x2, z: zc + d / 2 - bd / 2, w: shaft.x - prev.x2, d: bd, y, h: 0.035, kind: 6, district: di, seed: rng(), flags: 0, shape: 0 });
            }
          }
          prev = shaft ? { x2: shaft.x + shaft.w, h: shaft.h, z: shaft.z, d: shaft.d } : null;
        }
      }
    }
  });

  // Broadway itself, interrupted by the park.
  const steps = 160;
  let runStart = -1;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const x = bw.x1 + (bw.x2 - bw.x1) * t;
    const z = bw.z1 + (bw.z2 - bw.z1) * t;
    const open = s < steps && !parks.some((pk) => inside(pk, x, z));
    if (open && runStart < 0) runStart = s;
    if (!open && runStart >= 0) {
      const t0 = runStart / steps;
      traces.push({
        x1: bw.x1 + (bw.x2 - bw.x1) * t0,
        z1: bw.z1 + (bw.z2 - bw.z1) * t0,
        x2: x,
        z2: z,
        width: AVE_W,
        level: 1,
      });
      runStart = -1;
    }
  }
  // Each district's tallest tower is its landmark and throws a searchlight; a few other tall ones do too.
  // Mid-rise roofs carry holographic screens.
  districts.forEach((_, di) => {
    const own = blocks.filter((b) => b.district === di).sort((p, q) => q.h - p.h);
    own.forEach((b, rank) => {
      const c = { x: b.x + b.w / 2, z: b.z + b.d / 2 };
      if (rank === 0 || (b.h > 2.2 && rng() < 0.12)) beams.push({ ...c, y: b.h, district: di, seed: rng() });
      else if (b.h > 0.5 && b.h < 2.4 && b.kind !== 2 && rng() < 0.07) {
        const w = Math.min(b.w, b.d) * (0.6 + rng() * 0.3);
        screens.push({ ...c, y: b.h + 0.01, w, h: w * (0.45 + rng() * 0.25), angle: Math.floor(rng() * 4) * (Math.PI / 2) + (rng() - 0.5) * 0.4, district: di, seed: rng() });
      }
    });
  });

  // Flying traffic also follows the boulevards between districts.
  traces.forEach((t) => {
    if (t.level === 0) lanes.push({ ...t, y: 3.2 + rng() * 1.2 });
  });

  // Maglev on concrete pylons down the middle of every boulevard (and round the waterfront).
  const RAIL_Y = 0.55;
  traces.forEach((t) => {
    if (t.level !== 0) return;
    rails.push({ x1: t.x1, z1: t.z1, x2: t.x2, z2: t.z2, y: RAIL_Y });
    const len = Math.hypot(t.x2 - t.x1, t.z2 - t.z1);
    const n = Math.max(1, Math.round(len / 1.1));
    for (let k = 0; k <= n; k++) {
      const x = t.x1 + ((t.x2 - t.x1) * k) / n;
      const z = t.z1 + ((t.z2 - t.z1) * k) / n;
      parts.push({ x: x - 0.025, z: z - 0.025, w: 0.05, d: 0.05, y: 0, h: RAIL_Y, kind: 9, district: 0, seed: rng(), flags: 0, shape: 0 });
    }
  });

  // Drone swarms circling each district's skyline.
  districts.forEach((r, di) => {
    const own = blocks.filter((b) => b.district === di).sort((p, q) => q.h - p.h);
    const hub = own[0];
    for (let k = 0; k < 160; k++) {
      const c = own[Math.floor(Math.pow(rng(), 2) * Math.min(own.length, 40))] ?? hub;
      drones.push({
        x: c.x + c.w / 2,
        z: c.z + c.d / 2,
        r: 0.2 + rng() * Math.min(r.w, r.d) * 0.3,
        y: 0.4 + rng() * Math.max(0.6, c.h * 1.1),
        speed: (0.08 + rng() * 0.25) * (rng() < 0.5 ? -1 : 1),
        phase: rng() * Math.PI * 2,
        district: di,
      });
    }
  });

  // 4. Pad ring + seal ring around the die edge.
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

  return { size: DIE_SIZE, core, districts, blocks, parts, spires, tanks, halos, beams, screens, rails, drones, features, landmarks, lanes, traces, pads };
}

const shrink = (r: Rect, k: number): Rect => ({
  x: r.x + (r.w * (1 - k)) / 2,
  z: r.z + (r.d * (1 - k)) / 2,
  w: r.w * k,
  d: r.d * k,
});

// One building on a lot: walk-up, masonry mid-rise, art-deco setback tower, glass tower or supertall pencil.
// Returns the tower shaft (for sky bridges), or null for low-rise.
function building(
  lot: Rect,
  v: number,
  peak: number,
  district: number,
  billboard: number,
  rng: Rng,
  { blocks, parts, spires, tanks, halos }: Pick<Floorplan, "blocks" | "parts" | "spires" | "tanks" | "halos">,
): (Rect & { h: number }) | null {
  const seed = rng();
  const lv = Math.min(1, Math.max(0, v + (rng() - 0.5) * 0.4));
  // Roofs: green roofs and solar on the low and mid-rise, pools on the glass towers; neon blade signs on mid-rises.
  const roofRoll = rng();
  const sign = rng() < 0.22 ? 32 : 0;
  const st = STYLE[district];
  const mega = rng() < st.mega ? 64 : 0;
  const add = (r: Rect, y: number, h: number, kind: Kind, top = false, shape: 0 | 1 | 2 = 0) => {
    let roof = 0;
    if (top) roof = kind === 0 ? (roofRoll < 0.22 ? 16 : 0) : roofRoll < 0.2 ? 4 : roofRoll < 0.34 ? 8 : 0;
    const screen = shape === 0 && h > 1.1 && kind !== 2 ? mega : 0; // video walls on the big shafts
    parts.push({ ...r, y, h, kind, district, seed, shape, flags: billboard + (top ? 2 : 0) + roof + (y === 0 && kind !== 0 ? sign : 0) + screen });
  };
  const tank = (r: Rect, y: number) => {
    const rad = Math.min(0.035, Math.min(r.w, r.d) * 0.22);
    const ox = (rng() - 0.5) * (r.w - rad * 3);
    const oz = (rng() - 0.5) * (r.d - rad * 3);
    tanks.push({ x: r.x + r.w / 2 + ox, z: r.z + r.d / 2 + oz, r: rad, y, h: rad * 1.6, district });
  };
  const spire = (r: Rect, y: number, h: number) => {
    spires.push({ x: r.x + r.w / 2, z: r.z + r.d / 2, r: Math.min(r.w, r.d) * 0.28, y, h: Math.min(h, MAX_TIP - y), district, seed });
  };
  let total = 0;
  let kind: Kind = 2;
  let shaft: (Rect & { h: number }) | null = null;

  if (lv < 0.22) {
    // brick walk-up / brownstone with a water tank on the roof
    total = 0.07 + rng() * 0.14;
    add(lot, 0, total, 2, true);
    if (rng() < 0.4) tank(lot, total);
  } else if (lv < 0.45) {
    kind = 1;
    total = 0.25 + rng() * 0.75;
    if (rng() < 0.5) {
      const base = total * (0.55 + rng() * 0.2);
      add(lot, 0, base, 1);
      add(shrink(lot, 0.8), base, total - base, 1, true);
      if (rng() < 0.5) tank(shrink(lot, 0.8), total);
    } else {
      add(lot, 0, total, 1, true);
      if (rng() < 0.45) tank(lot, total);
    }
  } else {
    const H = Math.min(REG_MAX, 0.7 + Math.pow(lv, 2.2) * peak * (0.6 + rng() * 0.5));
    const style = rng();
    const small = Math.min(lot.w, lot.d) < 0.28;
    if (style < 0.14 && H > 2) {
      // supertall pencil tower (432 Park, Steinway): very slender, on a low podium
      kind = 5;
      const pod = 0.08 + rng() * 0.1;
      add(lot, 0, pod, 1);
      const s = Math.min(lot.w, lot.d) * (0.55 + rng() * 0.25);
      const foot = { x: lot.x + lot.w / 2 - s / 2, z: lot.z + lot.d / 2 - s / 2, w: s, d: s };
      total = Math.min(MAX_H, H * 1.15);
      add(foot, pod, total - pod, 5, true);
      shaft = { ...foot, h: total };
      spire(foot, total, 0.25 + rng() * 0.25);
    } else if (style < 0.14 + st.deco * 0.6 && !small) {
      // art-deco setback tower (Empire State, Chrysler): masonry tiers stepping back to a spire
      kind = 1;
      total = H;
      const tiers = 3 + Math.floor(rng() * 2);
      const frac = [0.42, 0.28, 0.18, 0.12];
      let y = 0;
      let foot = lot;
      for (let t = 0; t < tiers; t++) {
        const h = t === tiers - 1 ? H - y : H * frac[t];
        add(foot, y, h, 1, t === tiers - 1);
        if (t === 0) shaft = { ...foot, h: H };
        y += h;
        if (t < tiers - 1) foot = shrink(foot, 0.7 + rng() * 0.12);
      }
      if (rng() < 0.6) spire(foot, H, 0.3 + rng() * 0.5);
      if (shaft) shaft.h = H * 0.42;
    } else {
      // glass curtain-wall tower on a stone podium, sometimes with a crown tier
      kind = 0;
      total = H;
      const pod = 0.1 + rng() * 0.12;
      add(lot, 0, pod, 1);
      const foot = shrink(lot, 0.82 + rng() * 0.12);
      const shapeRoll = rng();
      const sq = Math.min(foot.w, foot.d);
      const square = { x: foot.x + foot.w / 2 - sq / 2, z: foot.z + foot.d / 2 - sq / 2, w: sq, d: sq };
      if (shapeRoll < st.round && sq > 0.16) {
        // round glass tower (3050 cylinder), sometimes a slimmer drum on top
        add(square, pod, H * 0.86 - pod, 0, false, 1);
        add(shrink(square, 0.78), H * 0.86, H * 0.14, 0, true, 1);
        if (rng() < 0.5) spire(shrink(square, 0.78), H, 0.3 + rng() * 0.3);
        shaft = { ...square, h: H };
      } else if (shapeRoll < st.round + st.twist && H > 2.0 && sq > 0.16) {
        // twisting, tapering supertall (Shanghai Tower, 3050 edition)
        add(square, pod, H - pod, 0, true, 2);
        spire(shrink(square, 0.5), H, 0.25 + rng() * 0.3);
        shaft = { ...square, h: H };
      } else if (rng() < 0.45) {
        const crown = H * (0.82 + rng() * 0.08);
        add(foot, pod, crown - pod, 0);
        add(shrink(foot, 0.72), crown, H - crown, 0, true);
        if (rng() < 0.4) spire(shrink(foot, 0.72), H, 0.25 + rng() * 0.35);
      } else {
        add(foot, pod, H - pod, 0, true);
        if (rng() < 0.25) spire(foot, H, 0.2 + rng() * 0.3);
      }
      if (!shaft) shaft = { ...foot, h: H };
    }
  }
  if (shaft && total > 2.4 && kind !== 1 && rng() < 0.35) {
    const r = Math.max(shaft.w, shaft.d) * (0.85 + rng() * 0.3);
    halos.push({ x: shaft.x + shaft.w / 2, z: shaft.z + shaft.d / 2, r, y: total * (0.55 + rng() * 0.3), district, seed });
  }
  blocks.push({ ...lot, h: total, kind, district, seed });
  return shaft;
}

// Each district's master tower, designed after its project. All flagged 128 so the shaders light them up.
function landmark(
  site: Rect,
  district: number,
  rng: Rng,
  out: Pick<Floorplan, "blocks" | "parts" | "spires" | "halos" | "features" | "landmarks">,
) {
  const seed = rng();
  const LM = 128 + 2;
  const cx = site.x + site.w / 2;
  const cz = site.z + site.d / 2;
  const s = Math.min(site.w, site.d);
  const sq = (k: number): Rect => ({ x: cx - (s * k) / 2, z: cz - (s * k) / 2, w: s * k, d: s * k });
  const add = (r: Rect, y: number, h: number, kind: Kind, shape: 0 | 1 | 2 = 0, flags = LM) =>
    out.parts.push({ ...r, y, h, kind, district, seed, flags, shape });
  const halo = (y: number, r: number) => out.halos.push({ x: cx, z: cz, r, y, district, seed: rng() });
  const feature = (type: Feature["type"], x: number, y: number, z: number, r: number) =>
    out.features.push({ type, x, y, z, r, district });
  const spire = (r: Rect, y: number, h: number) =>
    out.spires.push({ x: r.x + r.w / 2, z: r.z + r.d / 2, r: Math.min(r.w, r.d) * 0.25, y, h: Math.min(h, MAX_TIP - y), district, seed });
  const H = LANDMARK_H;
  let top = H;
  add(site, 0, 0.06, 1, 0, 128); // lit plaza podium

  if (district === 0) {
    // RecoverOps — "The Uplift": five glass bars ranked by height, like the engine's ranked decisions
    const n = 5;
    const bw = (site.w * 0.86) / n;
    for (let i = 0; i < n; i++) {
      const h = H * (0.42 + 0.58 * Math.pow(i / (n - 1), 1.3));
      add({ x: site.x + site.w * 0.07 + i * bw + bw * 0.08, z: cz - s * 0.3, w: bw * 0.84, d: s * 0.6 }, 0.06, h - 0.06, 0);
    }
    spire({ x: site.x + site.w * 0.07 + (n - 1) * bw, z: cz - s * 0.3, w: bw * 0.84, d: s * 0.6 }, H, 0.45);
    top = H + 0.45;
  } else if (district === 1) {
    // VigileAI — "The Vault": a stone monolith inside a shield dome, ringed by audit locks
    const m = sq(0.46);
    add(m, 0.06, H - 0.06, 1);
    feature("dome", cx, 0.06, cz, s * 0.5);
    [0.42, 0.62, 0.82].forEach((k) => halo(H * k, s * 0.42));
  } else if (district === 2) {
    // ECHO — "Neural Spire": a twisting tower wrapped in layer rings, neurons orbiting it
    add(sq(0.5), 0.06, H - 0.06, 0, 2);
    [0.3, 0.48, 0.66, 0.84].forEach((k, i) => halo(H * k, s * (0.38 + i * 0.07)));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rng();
      const rr = s * (0.5 + rng() * 0.3);
      feature("orb", cx + Math.cos(a) * rr, H * (0.25 + rng() * 0.65), cz + Math.sin(a) * rr, 0.035 + rng() * 0.025);
    }
    spire(sq(0.25), H, 0.4);
    top = H + 0.4;
  } else if (district === 3) {
    // MARK XLVII — "Arc Tower": a round Stark-style tower, a landing deck, an arc reactor on its face
    const deckY = H * 0.8;
    add(sq(0.56), 0.06, deckY - 0.06, 0, 1);
    feature("deck", cx, deckY, cz, s * 0.48);
    add(sq(0.36), deckY + 0.03, H - deckY - 0.03, 0, 1);
    feature("reactor", cx, H * 0.55, cz + s * 0.28 + 0.012, 0.1);
  } else if (district === 4) {
    // NEXUS — "Broadcast Tower": video walls on every face and a transmitter mast
    const t = sq(0.54);
    add(t, 0.06, H * 0.9 - 0.06, 0, 0, LM + 64);
    spire(sq(0.2), H * 0.9, 0.55);
    top = H * 0.9 + 0.55;
  } else if (district === 5) {
    // Hughes — "Uplink": a round tower with a satellite dish on the roof tracking the sky
    const dishY = H * 0.86;
    add(sq(0.5), 0.06, dishY - 0.06, 0, 1);
    feature("dish", cx, dishY, cz, s * 0.42);
    top = dishY + s * 0.3;
  } else {
    // PlacementIQ — "Boot Obelisk": the original art-deco tower, a boot-progress ring round its waist
    let foot = sq(0.62);
    let y = 0.06;
    [0.45, 0.3, 0.25].forEach((k, i) => {
      const h = (H - 0.06) * k;
      add(foot, y, h, 1);
      y += h;
      if (i < 2) foot = { x: foot.x + foot.w * 0.15, z: foot.z + foot.d * 0.15, w: foot.w * 0.7, d: foot.d * 0.7 };
    });
    spire(foot, H, 0.5);
    halo(H * 0.47, s * 0.5);
    top = H + 0.5;
  }
  out.blocks.push({ ...site, h: H, kind: 0, district, seed });
  out.landmarks.push({ x: cx, z: cz, top: Math.min(top, MAX_TIP), district });
}
