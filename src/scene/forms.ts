import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Machined shapes for the package and the board: walls that follow a profile round a rounded rectangle, with the
// fillets a real part has. The edges are what catch the light, so they're worth the triangles.

type Turn = { x: number; z: number; nx: number; nz: number }; // corner centre, and the way out from it
function outline(w: number, d: number, r: number, seg: number): Turn[] {
  const out: Turn[] = [];
  for (let c = 0; c < 4; c++) {
    const [sx, sz] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][c];
    for (let k = 0; k <= seg; k++) {
      const a = (c + k / seg) * (Math.PI / 2);
      out.push({ x: sx * (w / 2 - r), z: sz * (d / 2 - r), nx: Math.cos(a), nz: Math.sin(a) });
    }
  }
  return out;
}

type Profile = [number, number][]; // how far in from the edge, and the height
// `n` steps of a quarter circle from one point of a profile to another; `hollow` curves the other way.
export function fillet([i0, y0]: [number, number], [i1, y1]: [number, number], n = 5, hollow = false): Profile {
  return Array.from({ length: n + 1 }, (_, k) => {
    const a = (k / n) * (Math.PI / 2);
    const [u, v] = hollow ? [Math.sin(a), 1 - Math.cos(a)] : [1 - Math.cos(a), Math.sin(a)];
    return [i0 + (i1 - i0) * u, y0 + (y1 - y0) * v];
  });
}

// Walls that climb face out, walls that descend face in. `cap` closes the last ring, facing up or down.
export function shell(w: number, d: number, r: number, profile: Profile, { seg = 8, cap = 0 }: { seg?: number; cap?: -1 | 0 | 1 } = {}) {
  const ring = outline(w, d, r, seg);
  const N = ring.length;
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  const facing = profile.slice(1).map(([i, y], k) => {
    const [di, dy] = [i - profile[k][0], y - profile[k][1]];
    const len = Math.hypot(di, dy) || 1;
    return { o: dy / len, y: di / len, len };
  });
  // Normals at a joint: shared if it's part of a curve, and there the longer face wins, so flat faces stay flat.
  const joint = (k: number, side: 0 | 1) => {
    const [a, b] = [facing[k - 1 + side], facing[k - side]];
    if (!b || !a || a.o * b.o + a.y * b.y < 0.62) return a ?? b;
    const [o, y] = [a.o * a.len + b.o * b.len, a.y * a.len + b.y * b.len];
    const len = Math.hypot(o, y);
    return { o: o / len, y: y / len };
  };
  const put = ([inset, y]: [number, number], n: { o: number; y: number }) => {
    const at = position.length / 3;
    for (const p of ring) {
      position.push(p.x + p.nx * (r - inset), y, p.z + p.nz * (r - inset));
      normal.push(p.nx * n.o, n.y, p.nz * n.o);
    }
    return at;
  };
  for (let k = 0; k + 1 < profile.length; k++) {
    if (facing[k].len === 1 && profile[k][0] === profile[k + 1][0] && profile[k][1] === profile[k + 1][1]) continue;
    const a = put(profile[k], k === 0 ? facing[0] : joint(k, 1));
    const b = put(profile[k + 1], k + 2 === profile.length ? facing[k] : joint(k + 1, 0));
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      index.push(a + i, b + i, b + j, a + i, b + j, a + j);
    }
  }
  if (cap) {
    const c = put(profile[profile.length - 1], { o: 0, y: cap });
    for (let i = 1; i < N - 1; i++) index.push(...(cap > 0 ? [c, c + i + 1, c + i] : [c, c + i, c + i + 1]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  g.setIndex(index);
  return g;
}

// A solid block standing on y = 0, with rounded corners and edges.
export function slab(w: number, h: number, d: number, r = 0.2, edge = 0.08, seg = 4) {
  const e = Math.min(edge, h / 2.01, r * 0.98);
  return shell(w, d, r, [[0, 0], ...fillet([0, h - e], [e, h], 3)], { seg, cap: 1 });
}

// Something turned on a lathe: [radius, height] from the outside bottom up to the middle of the top.
export function turned(profile: [number, number][], seg = 28) {
  const parts = profile.slice(1).map((p, k) => new THREE.LatheGeometry([new THREE.Vector2(...profile[k]), new THREE.Vector2(...p)], seg));
  parts.forEach((g) => g.deleteAttribute("uv"));
  return mergeGeometries(parts);
}
