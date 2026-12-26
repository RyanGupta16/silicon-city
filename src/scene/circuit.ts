import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SOCKET } from "./chip";
import { shell, slab, turned } from "./forms";
import { mulberry32 } from "./plan";

// The circuit board round the processor, laid out as a real one is: power regulators along the back with their finned
// heatsink, memory on the right, storage and a controller on the left, expansion slots in front, and the wiring that
// joins them. Everything is merged into two meshes, one for metal and one for the rest, coloured per part.

export const BOARD_Y = -1.02;

type Part = { g: THREE.BufferGeometry; metal: boolean };
type Place = { x: number; z: number; turn?: number; y?: number };
const tint = (g: THREE.BufferGeometry, color: string) => {
  g.deleteAttribute("uv");
  const [r, green, b] = new THREE.Color(color).toArray().map((v) => Math.round(v * 255));
  const n = g.attributes.position.count;
  const c = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) c.set([r, green, b, 255], i * 4);
  g.setAttribute("color", new THREE.BufferAttribute(c, 4, true));
  return g;
};
const part = (g: THREE.BufferGeometry, color: string, metal = false): Part => ({ g: tint(g, color), metal });
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
const many = (g: THREE.BufferGeometry[]) => {
  const all = mergeGeometries(g);
  g.forEach((x) => x.dispose());
  return all;
};
const steps = (n: number, f: (k: number, u: number) => THREE.BufferGeometry) => many(Array.from({ length: n }, (_, k) => f(k, k - (n - 1) / 2)));

const INK = "#1c1d20";
const FERRITE = "#4a4b50";
const GRAPHITE = "#4b4d53";
const TIN = "#c9c9ca";
const ALUMINIUM = "#b9babd";
const COPPER = "#c8784e";

// ---- the parts
const inductor = () => [part(slab(3, 2.5, 3, 0.36, 0.16, 3).translate(0, 0.12, 0), FERRITE), part(many([-1, 1].map((s) => slab(0.5, 0.5, 1.9, 0.06, 0.04, 1).translate(s * 1.42, 0, 0))), COPPER, true)];
const stage = () => [part(slab(2.3, 0.46, 2.6, 0.1, 0.07, 2).translate(0, 0.05, 0), INK), part(many([-1, 1].map((s) => steps(5, (_, u) => box(0.24, 0.12, 0.34, u * 0.42, 0, s * 1.36)))), TIN, true)];
const can = (r: number, h: number) => [
  part(slab(r * 2.1, 0.32, r * 2.1, r * 0.35, 0.06, 2), INK),
  part(turned([[r, 0.3], [r, 0.62], [r * 0.93, 0.74], [r * 0.93, 0.86], [r, 0.98], [r, h - 0.16], [r * 0.95, h - 0.03], [r * 0.86, h], [0, h]], 30), ALUMINIUM, true),
  part(new THREE.CylinderGeometry(r * 0.84, r * 0.84, 0.02, 22, 1, false, 0, Math.PI).translate(0, h + 0.012, 0), "#2f3036"), // the band that marks its polarity
];
const heatsink = (w: number, d: number, h: number, n: number, color = GRAPHITE) => [
  part(slab(w, 1.1, d, 0.3, 0.12, 2), color, true),
  part(steps(n, (k, u) => box((w / n) * 0.34, h - 1.1 - (k % 6 === 5 ? 0.7 : 0), d - 0.5, (u * (w - 0.8)) / n, 1.1)), color, true),
];
function memory(len: number) {
  return [
    part(slab(2.3, 1.5, len + 5, 0.2, 0.1, 2), INK),
    part(many([-1, 1].map((s) => slab(1.7, 2.7, 1.5, 0.3, 0.2, 3).translate(0, 0, s * (len / 2 + 1.7)))), "#3b3c40"),
    part(box(0.34, 4.6, len, 0, 0.9), "#23312b"),
    part(slab(1.35, 3.4, len - 1.6, 0.18, 0.14, 2).translate(0, 1.8, 0), GRAPHITE, true),
    part(slab(0.72, 0.42, len - 9, 0.18, 0.12, 2).translate(0, 5.18, 0), "#8d8d90", true),
    part(many([-1, 1].flatMap((s) => [steps(15, (_, u) => box(0.1, 1.9, 0.42, s * 0.69, 2.5, u * ((len - 9) / 15))), box(0.06, 0.1, len - 6, s * 0.69, 4.75, 0)])), "#6d6e73", true),
  ];
}
const card = () => [
  part(slab(9.6, 0.36, 37, 0.3, 0.05, 2).translate(0, 0.9, 0), "#202722"),
  part(slab(9.2, 1.2, 31, 0.35, 0.16, 3).translate(0, 1.26, -1.6), GRAPHITE, true),
  part(steps(13, (_, u) => box(8, 0.16, 0.9, 0, 2.42, u * 2.05 - 1.6)), "#64666c", true),
  part(slab(9.8, 1.6, 2.2, 0.2, 0.1, 2).translate(0, 0, -18.4), INK),
  part(turned([[0.85, 0], [0.85, 1.3], [1.15, 1.32], [1.15, 1.56], [0.5, 1.62], [0.5, 1.45], [0, 1.45]], 24).translate(0, 0, 18.2), "#d9b66f", true),
];
const slot = (len: number) => [
  part(slab(len, 3.6, 2.6, 0.2, 0.14, 2), INK),
  part(box(len - 1.6, 0.05, 0.62, 0, 3.6, 0), "#060607"),
  part(slab(2.2, 4.6, 2.3, 0.3, 0.2, 2).translate(len / 2 + 1, 0, 0), "#3b3c40"),
  part(steps(Math.floor(len / 1.1), (_, u) => box(0.34, 0.03, 0.18, u * 1.1, 3.62, 0.48)), "#d9b66f", true),
];
const shield = (w: number, d: number, h: number) => [part(slab(w, h, d, 0.5, 0.22, 3), ALUMINIUM, true), part(many([-1, 1].flatMap((a) => [-1, 1].map((b) => new THREE.CylinderGeometry(0.34, 0.34, 0.03, 16).translate((a * (w - 2.4)) / 2, h, (b * (d - 2.4)) / 2)))), "#77787c", true)];
const plug = (n: number) => [
  part(slab(n * 1.9 + 0.6, 4.6, 4.4, 0.2, 0.12, 2), INK),
  part(steps(n * 2, (k) => box(1.25, 0.04, 1.25, (Math.floor(k / 2) - (n - 1) / 2) * 1.9, 4.6, k % 2 ? 0.95 : -0.95)), "#050506"),
];
const choke = () => {
  const turns = Array.from({ length: 22 }, (_, k) => {
    const a = (k / 25) * Math.PI * 2;
    return new THREE.TorusGeometry(0.98, 0.15, 7, 16).rotateY(-a).translate(Math.cos(a) * 1.72, 0.95, Math.sin(a) * 1.72);
  });
  return [part(new THREE.TorusGeometry(1.72, 0.78, 10, 36).rotateX(Math.PI / 2).translate(0, 0.95, 0), "#39403c"), part(many(turns), COPPER, true)];
};
const crystal = () => [part(slab(4.6, 1.3, 2, 0.95, 0.3, 5), TIN, true)];
const small = (w: number, h: number, d: number, body = "#a58561") => [part(slab(w * 0.62, h, d, 0.04, 0.03, 1), body), part(many([-1, 1].map((s) => slab(w * 0.2, h + 0.02, d + 0.02, 0.04, 0.03, 1).translate(s * w * 0.4, 0, 0))), TIN, true)];
const lead = () => {
  const s = new THREE.Shape(); // seen from its end
  [[0, 0.62], [0.42, 0.62], [0.72, 0.1], [1.3, 0.1], [1.3, 0], [0.62, 0], [0.34, 0.5], [0, 0.5]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return mergeable(new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false }).translate(0, 0, -0.2).rotateY(-Math.PI / 2));
};
const mergeable = (g: THREE.BufferGeometry) => g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
// A chip with legs on two sides, or on all four when it's square.
function legged(w: number, d: number, h: number) {
  const legs: THREE.BufferGeometry[] = [];
  const one = lead();
  for (let side = 0; side < 4; side++) {
    if (side % 2 && w !== d) continue;
    const [span, reach] = side % 2 ? [d, w] : [w, d];
    const n = Math.floor((span - 1.2) / 0.9);
    for (let i = 0; i < n; i++) legs.push(one.clone().translate((i - (n - 1) / 2) * 0.9, 0, reach / 2 - 0.05).rotateY((side * Math.PI) / 2));
  }
  one.dispose();
  return [part(slab(w, h, d, 0.42, 0.16, 3).translate(0, 0.1, 0), INK), part(many(legs), TIN, true)];
}

// The other chips are marked with tools from the résumé.
type Chip = Place & { w: number; d: number; h: number; name: string };
export const CHIPS: Chip[] = [
  { x: -39, z: -21, w: 15, d: 15, h: 1.3, name: "PostgreSQL" },
  { x: -27, z: 34, w: 12, d: 12, h: 1.3, name: "React" },
  { x: 4, z: 34, w: 17, d: 9, h: 1.2, name: "TypeScript" },
  { x: 62, z: -30, w: 15, d: 15, h: 1.3, name: "Python" },
  { x: 62, z: 22, w: 16, d: 9, h: 1.2, turn: Math.PI / 2, name: "Docker" },
  { x: 27, z: 36, w: 11, d: 11, h: 1.2, name: "PyTorch" },
];

type Rect = { x: number; z: number; w: number; d: number };
export function layBoard(few: boolean) {
  const lists: { metal: THREE.BufferGeometry[]; matte: THREE.BufferGeometry[] } = { metal: [], matte: [] };
  const m = new THREE.Matrix4();
  // Put copies of one component on the board, then let the pattern go.
  const set = (parts: Part[], at: Place[]) => {
    for (const p of parts) {
      for (const { x, z, turn = 0, y = 0 } of at) lists[p.metal ? "metal" : "matte"].push(p.g.clone().applyMatrix4(m.makeRotationY(turn).setPosition(x, BOARD_Y + y, z)));
      p.g.dispose();
    }
  };
  const row = (n: number, x: number, z: number, dx: number, dz = 0, turn = 0): Place[] => Array.from({ length: n }, (_, k) => ({ x: x + (k - (n - 1) / 2) * dx, z: z + (k - (n - 1) / 2) * dz, turn }));
  const Q = Math.PI / 2;

  // power, along the back
  set(stage(), [...row(11, 0, -23.2, 3.5), ...row(3, -24.6, -13, 0, 3.6, Q)]);
  set(inductor(), [...row(11, 0, -27.3, 3.5), ...row(3, -28.8, -13, 0, 3.6)]);
  set(can(1.4, 2.7), [...row(12, 0, -31.9, 3.4), ...row(4, 27, -24.6, 0, 3.5), ...row(5, -25.6, 12, 0, 3.4)]);
  set(heatsink(46, 10, 4, 34), [{ x: 0, z: -42 }]);
  set(heatsink(9.5, 26, 5, 9), [{ x: -58, z: -26 }]);
  set(plug(4), [{ x: -13, z: -55 }, { x: 5, z: -55 }]);
  set(can(2.1, 4.8), [...row(3, 26, -54, 5), ...row(4, -62, 40, 0, 5.2)]);
  // memory, on the right
  set(memory(60), [34.5, 39.3, 44.1, 48.9].map((x) => ({ x, z: 0 })));
  // storage and controllers, on the left
  set(card(), [{ x: -43, z: 20 }]);
  set(crystal(), [{ x: -26.5, z: -28, turn: Q }, { x: 15.5, z: 27, turn: 0 }]);
  set(choke(), [{ x: -25, z: 25.4 }, { x: 24.6, z: 25.4 }]);
  set(shield(16, 22, 2.6), [{ x: 66, z: 0 }, { x: -64, z: 12 }]);
  // expansion slots, in front
  set(slot(52), [{ x: -4, z: 52 }, { x: -4, z: 63 }, { x: -4, z: 74 }]);
  for (const c of CHIPS) set(legged(c.w, c.d, c.h), [c]);
  // the small parts, in ordered banks beside what they serve
  const bank = (x: number, z: number, cols: number, rows: number, turn = 0): Place[] => Array.from({ length: cols * rows }, (_, k) => ({ x: x + ((k % cols) - (cols - 1) / 2) * 1.5, z: z + (Math.floor(k / cols) - (rows - 1) / 2) * 1.5, turn }));
  const caps = [
    ...bank(-20.6, 21, 3, 3, Q), ...bank(21, 21.2, 3, 3, Q), ...bank(-9, 24.6, 9, 1, Q), ...bank(6, 24.6, 5, 1, Q), ...bank(23.4, 0, 1, 12), ...bank(-22.6, 2, 1, 7), ...bank(21.2, -20.8, 3, 2, Q),
    ...bank(-39, -31.4, 9, 2, Q), ...bank(-39, -10.8, 7, 1, Q), ...bank(-28.6, -20, 2, 6), ...bank(-27, 43.4, 7, 1, Q), ...bank(4, 27.4, 9, 1, Q), ...bank(4, 41.4, 9, 1, Q), ...bank(27, 44.4, 6, 1, Q), ...bank(17.6, 34, 1, 6), ...bank(-15.6, 34, 1, 7),
    ...bank(62, -19, 8, 2, Q), ...bank(62, -41, 8, 1, Q), ...bank(54.6, 22, 1, 10), ...bank(-52, -10, 2, 9), ...bank(30, -39, 1, 9), ...bank(36, -39, 5, 2, Q),
  ];
  const kinds = [["#a58561", 0], ["#2a2b2e", 1], ["#8e7354", 2]] as const;
  for (const [color, k] of kinds) set(small(1.24, k === 1 ? 0.34 : 0.56, 0.66, color), caps.filter((_, i) => (i % 7 === 3 ? 1 : i % 5 === 1 ? 2 : 0) === k));
  // where the board is screwed down
  const holes = [[-31, -37], [30.5, -45], [-55, 1], [42, 42], [-36, 46]].map(([x, z]) => ({ x, z }));
  set([part(new THREE.CylinderGeometry(2.3, 2.3, 0.05, 40).translate(0, 0.025, 0), "#d9b66f", true), part(turned([[1.55, 0.04], [1.55, 0.5], [1.2, 0.86], [0.62, 0.95], [0.62, 0.5], [0, 0.5]], 32), ALUMINIUM, true)], holes);

  // and beyond, more of the same, in rows, until the haze takes it
  if (!few) {
    const rng = mulberry32(77);
    const taken: Rect[] = [{ x: 0, z: 0, w: 124, d: 132 }, { x: 2, z: 74, w: 72, d: 14 }];
    const free = (x: number, z: number, w: number, d: number) => {
      if (taken.some((t) => Math.abs(t.x - x) < (t.w + w) / 2 && Math.abs(t.z - z) < (t.d + d) / 2)) return false;
      taken.push({ x, z, w: w + 5, d: d + 5 });
      return true;
    };
    const far: [() => Part[], number, number, number, number][] = [
      [() => heatsink(30, 12, 9, 20), 30, 12, 9, 2],
      [() => heatsink(12, 34, 7.5, 9), 12, 34, 8, 2],
      [() => memory(52), 5, 56, 8, 5],
      [() => can(2.2, 6.6), 6, 6, 10, 6],
      [() => can(1.6, 4.4), 4, 4, 14, 8],
      [() => shield(20, 16, 3), 20, 16, 9, 1],
      [() => legged(16, 16, 1.4), 18, 18, 11, 1],
      [() => inductor(), 4, 4, 10, 7],
      [() => plug(6), 13, 5, 7, 2],
    ];
    for (const [make, w, d, tries, n] of far) {
      const at: Place[] = [];
      for (let t = 0; t < tries * 5 && at.length < tries * n; t++) {
        const a = rng() * Math.PI * 2;
        const r = 74 + rng() * 78;
        const [x, z] = [Math.round((Math.cos(a) * r) / 4) * 4, Math.round((Math.sin(a) * r) / 4) * 4];
        if (!free(x, z, w * n, d)) continue;
        for (let k = 0; k < n; k++) at.push({ x: x + (k - (n - 1) / 2) * w * 1.04, z });
      }
      set(make(), at);
    }
  }
  const join = (l: THREE.BufferGeometry[]) => many(l);
  return { metal: join(lists.metal), matte: join(lists.matte), wiring: wiring(), vias: vias() };
}

// ---- Wiring. A bundle of traces is one ribbon; the shader draws its lines, so they stay clean at any distance.
type P = [number, number];
function wiring() {
  const position: number[] = [];
  const lane: number[] = []; // across the bundle in traces, and how much of each lane is copper
  const index: number[] = [];
  const ribbon = (pts: P[], n: number, pitch = 0.42, fill = 0.5) => {
    const half = (n * pitch) / 2;
    const base = position.length / 3;
    pts.forEach((p, i) => {
      const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
      const unit = (u: P, v: P): P => {
        const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
        return [(v[0] - u[0]) / l, (v[1] - u[1]) / l];
      };
      const [d1, d2] = [i ? unit(a, p) : unit(p, b), i < pts.length - 1 ? unit(p, b) : unit(a, p)];
      let [nx, nz] = [-(d1[1] + d2[1]), d1[0] + d2[0]];
      const l = Math.hypot(nx, nz);
      nx /= l;
      nz /= l;
      const mitre = half / Math.max(0.4, nx * -d1[1] + nz * d1[0]);
      for (const s of [-1, 1]) {
        position.push(p[0] + nx * mitre * s, BOARD_Y + 0.006, p[1] + nz * mitre * s);
        lane.push(s < 0 ? 0 : n, fill);
      }
      if (i) index.push(base + i * 2 - 2, base + i * 2 - 1, base + i * 2, base + i * 2 - 1, base + i * 2 + 1, base + i * 2);
    });
  };
  const S = SOCKET / 2 + 0.2;
  // Straight, a 45° jog, straight.
  const jog = (from: P, to: P, first: number, along: 0 | 1): P[] => {
    const side = (1 - along) as 0 | 1;
    const dir = Math.sign(to[along] - from[along]);
    const off = to[side] - from[side];
    const a: P = [...from];
    a[along] += dir * first;
    const b: P = [...a];
    b[along] += dir * Math.abs(off);
    b[side] = to[side];
    return [from, a, b, to];
  };
  for (let k = 0; k < 6; k++) {
    const u = k - 2.5;
    ribbon(jog([S, u * 5], [50, u * 9.2], 1.2 + (2.5 - Math.abs(u)) * 1.5, 0), 9); // to the memory
    ribbon(jog([u * 5.2 + 0.4, S], [u * 8 - 4, 74], 1.6 + (2.5 - Math.abs(u)) * 2.2, 1), 8); // to the slots
  }
  for (let k = 0; k < 4; k++) {
    const u = k - 1.5;
    ribbon(jog([-S, 8 + u * 4.6], [-60, 20 + u * 5], 2 + (1.5 - u) * 2.4, 0), 8);
    ribbon(jog([-S, -13 + u * 4], [-34, -21 + u * 3.4], 2.2 + (u + 1.5) * 1.6, 0), 7);
  }
  for (let k = 0; k < 11; k++) ribbon([[(k - 5) * 3.5, -S], [(k - 5) * 3.5, -26]], 1, 2.7, 0.94);
  // long buses that run off into the distance
  for (const [z, x0, x1, n] of [[-49, -150, 150, 12], [-64, -150, 60, 9], [47, 32, 160, 10], [84, -160, 150, 14], [-78, -40, 160, 12]] as const) ribbon([[x0, z], [x1, z]], n, 0.5);
  for (const [x, z0, z1, n] of [[57, -150, 150, 10], [-54, 45, 160, 9], [-73, -150, 150, 13], [78, -140, 150, 11], [-32, -150, -42, 8], [20, -150, -48, 9]] as const) ribbon([[x, z0], [x, z1]], n, 0.5);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute("aLane", new THREE.Float32BufferAttribute(lane, 2));
  g.setIndex(index);
  return g;
}

// Plated holes, in tidy fields between the parts.
function vias() {
  const at: P[] = [];
  const field = (x: number, z: number, cols: number, rows: number, pitch = 1.1) => {
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) if ((i * 7 + j * 3) % 5) at.push([x + (i - (cols - 1) / 2) * pitch, z + (j - (rows - 1) / 2) * pitch]);
  };
  field(-14.5, 28.4, 7, 3);
  field(14, 22.4, 8, 2);
  field(-32, 9, 4, 7);
  field(-30.5, -3, 4, 5);
  field(29.6, 18, 2, 12);
  field(29.6, -12, 2, 10);
  field(-10, 44.6, 16, 2);
  field(16, 46, 9, 2);
  field(-48, -22, 3, 9);
  field(25, -34.5, 4, 3);
  field(-24, -34, 4, 4);
  field(55, 0, 3, 14);
  field(-52, 33, 4, 6);
  return at;
}

// The frame round the socket on the board: a printed outline, and a mark at the first corner.
export function printed() {
  const line = (w: number, d: number, x: number, z: number, t = 0.13) => shell(w, d, 0.5, [[0, BOARD_Y + 0.012], [t, BOARD_Y + 0.012]], { seg: 3 }).translate(x, 0, z);
  const lines = [line(SOCKET + 1.5, SOCKET + 1.5, 0, 0, 0.2), ...CHIPS.map((c) => (c.turn ? line(c.d + 4.2, c.w + 1.6, c.x, c.z) : line(c.w + (c.w === c.d ? 4.2 : 1.6), c.d + 4.2, c.x, c.z)))];
  return many(lines);
}
