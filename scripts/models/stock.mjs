// Stock: the shapes the project objects are machined from, and the bench they're put together on.
import * as THREE from "three";

export const TAU = Math.PI * 2;
export const range = (n) => Array.from({ length: n }, (_, i) => i);
export const mix = (a, b, t) => a + (b - a) * t;
const UP = new THREE.Vector3(0, 1, 0);

// ---------- shapes ----------
// Tools leave fine marks in metal, and reflections smear across them. Round a turned part they run in circles about its
// axis (0 x, 1 y, 2 z); along anything else they run lengthways. A drawn wire or a polished ball has none.
const turned = (g, axis) => { g.userData.turned = axis; return g; };
export const polished = (g) => turned(g, -1);
const soup = (position, uv) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  if (uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
};
// A surface through rows of points. It faces along (down the rows) × (across the columns).
export function skin(rows, { around = false, flip = false, uv } = {}) {
  const position = [];
  const uvs = uv && [];
  const n = rows[0].length;
  for (let i = 0; i + 1 < rows.length; i++)
    for (let j = 0; j < (around ? n : n - 1); j++) {
      const k = (j + 1) % n;
      const quad = [[i, j], [i + 1, j], [i + 1, k], [i, j], [i + 1, k], [i, k]];
      for (const [a, b] of flip ? quad.reverse() : quad) {
        position.push(...rows[a][b]);
        if (uv) uvs.push(...uv(a, b));
      }
    }
  return soup(position, uvs);
}
// Turned on a lathe: [radius, height] from the middle of the underside, out, up and back in to the middle of the top.
export const lathe = (profile, seg = 64) => turned(skin(profile.map(([r, y]) => range(seg).map((j) => [Math.cos((j / seg) * TAU) * r, y, Math.sin((j / seg) * TAU) * r])), { around: true }), 1);
// The same, lying down to face the viewer.
export const dial = (profile, seg = 64) => turned(lathe(profile, seg).rotateX(Math.PI / 2), 2);
export const rod = (r, h, c = 0.012, seg = 20) => {
  const k = Math.min(c, r * 0.4, h * 0.4);
  return lathe([[0, 0], [r - k, 0], [r, k], [r, h - k], [r - k, h], [0, h]], seg);
};
// A ring standing on y = 0, between two radii.
export const hoop = (r0, r1, h, c = 0.01, seg = 72) => {
  const k = Math.min(c, (r1 - r0) * 0.4, h * 0.4);
  return lathe([[r0, k], [r0 + k, 0], [r1 - k, 0], [r1, k], [r1, h - k], [r1 - k, h], [r0 + k, h], [r0, h - k], [r0, k]], seg);
};
export const loop = (r, t, seg = 128, sides = 6) => turned(new THREE.TorusGeometry(r, t, sides, seg), 2);
export const ball = (r, seg = 24) => polished(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.6)));
export const bead = (r, detail = 1) => polished(new THREE.IcosahedronGeometry(r, detail));
// A block with its edges eased.
export function box(w, h, d, r = 0.014) {
  const half = [w / 2, h / 2, d / 2];
  const k = Math.min(r, ...half.map((x) => x * 0.96));
  const corner = (s, face) => s.map((sign, axis) => sign * (half[axis] - (axis === face ? 0 : k)));
  const signs = range(8).map((i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]);
  const tris = signs.map((s) => [corner(s, 0), corner(s, 1), corner(s, 2)]);
  for (let axis = 0; axis < 3; axis++) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
    for (const a of [-1, 1]) {
      const at = (su, sv, face) => { const s = []; s[axis] = a; s[u] = su; s[v] = sv; return corner(s, face); };
      tris.push([at(-1, -1, axis), at(1, -1, axis), at(1, 1, axis)], [at(-1, -1, axis), at(1, 1, axis), at(-1, 1, axis)]);
    }
    for (const su of [-1, 1])
      for (const sv of [-1, 1]) {
        const at = (sa, face) => { const s = []; s[axis] = sa; s[u] = su; s[v] = sv; return corner(s, face); };
        tris.push([at(-1, u), at(1, u), at(1, v)], [at(-1, u), at(1, v), at(-1, v)]);
      }
  }
  // it's convex, so every face looks away from the middle
  const [A, B, C, N] = range(4).map(() => new THREE.Vector3());
  return soup(tris.flatMap((t) => {
    [A, B, C].forEach((x, i) => x.fromArray(t[i]));
    N.subVectors(B, A).cross(C.clone().sub(A));
    return (N.dot(A.clone().add(B).add(C)) < 0 ? [t[0], t[2], t[1]] : t).flat();
  }));
}
// A flat shape given thickness, from z = 0 toward the viewer, never larger than its outline.
export function prism(shape, depth, bevel = 0.012, { curve = 10, steps = 1 } = {}) {
  const b = Math.min(bevel, depth * 0.48);
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: steps, curveSegments: curve });
  g.deleteAttribute("uv");
  if (shape.round) turned(g, 2);
  return g.translate(0, 0, b);
}
// The same lying on y = 0; the top of the drawing is the far side.
export const plate = (shape, h, bevel, more) => { const g = prism(shape, h, bevel, more).rotateX(-Math.PI / 2); return shape.round ? turned(g, 1) : g; };
// A flat picture facing the viewer; `uv` is the part of the object's print it shows, left bottom to right top.
export const picture = (w, h, [u0, v0, u1, v1] = [0, 0, 1, 1]) =>
  skin([[[-w / 2, h / 2, 0], [w / 2, h / 2, 0]], [[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0]]], { uv: (i, j) => [j ? u1 : u0, i ? v0 : v1] });
// A wire or a cable through some points.
export function wire(points, r, { seg = 24, sides = 7, tension = 0.5, closed = false } = {}) {
  const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, "catmullrom", tension);
  const tube = new THREE.TubeGeometry(path, seg, r, sides, closed);
  tube.deleteAttribute("uv");
  return polished(tube);
}
// Wire wound on a former: w × h across, its turns side by side along y.
export function winding(w, h, r, turns, gauge) {
  const outline = range(4).flatMap((c) => {
    const [sx, sz] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][c];
    return range(5).map((k) => { const a = (c + k / 4) * (Math.PI / 2); return [sx * (w / 2 - r), sz * (h / 2 - r), Math.cos(a), Math.sin(a)]; });
  });
  const rows = range(turns).flatMap((t) => [0.02, 0.2, 0.5, 0.8, 0.98].map((s) => {
    const out = r - gauge / 2 + (gauge / 2) * Math.sin(s * Math.PI);
    return outline.map(([x, z, nx, nz]) => [x + nx * out, (t + s - turns / 2) * gauge, z + nz * out]);
  }));
  return polished(skin(rows, { around: true }));
}

// ---------- outlines ----------
export function rrect(w, h, r, into = new THREE.Shape()) {
  const [x, y] = [w / 2, h / 2];
  const [a, b, c, d] = Array.isArray(r) ? r : [r, r, r, r]; // right top, left top, left bottom, right bottom
  into.moveTo(x, -y + d).lineTo(x, y - a).absarc(x - a, y - a, a, 0, Math.PI / 2, false);
  into.lineTo(-x + b, y).absarc(-x + b, y - b, b, Math.PI / 2, Math.PI, false);
  into.lineTo(-x, -y + c).absarc(-x + c, -y + c, c, Math.PI, Math.PI * 1.5, false);
  into.lineTo(x - d, -y).absarc(x - d, -y + d, d, Math.PI * 1.5, TAU, false);
  return into;
}
export function sector(r0, r1, a0, a1) {
  const s = new THREE.Shape();
  s.absarc(0, 0, r1, a0, a1, false);
  s.absarc(0, 0, r0, a1, a0, true);
  s.round = true;
  return s.closePath();
}
export function annulus(r0, r1) {
  const s = new THREE.Shape().absarc(0, 0, r1, 0, TAU, false);
  s.holes.push(new THREE.Path().absarc(0, 0, r0, 0, TAU, true));
  s.round = true;
  return s;
}
export const polygon = (points, into = new THREE.Shape()) => { points.forEach(([x, y], i) => (i ? into.lineTo(x, y) : into.moveTo(x, y))); return into.closePath(); };
// A polygon with every corner rounded.
export function rounded(points, r, into = new THREE.Shape()) {
  const n = points.length;
  const from = (i, j) => {
    const [p, q] = [points[i], points[j]];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const k = Math.min(r / d, 0.48);
    return [mix(p[0], q[0], k), mix(p[1], q[1], k)];
  };
  points.forEach((p, i) => {
    const [a, b] = [from(i, (i + n - 1) % n), from(i, (i + 1) % n)];
    if (i) into.lineTo(...a);
    else into.moveTo(...a);
    into.quadraticCurveTo(...p, ...b);
  });
  return into.closePath();
}

// ---------- the bench ----------
// Every corner gets the normal of the faces that meet there gently, the larger ones counting for more: large faces
// stay flat and a single narrow chamfer reads as a rounded edge.
export function shade(geometry, degrees = 40) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = g.attributes.position.array;
  const uv = g.attributes.uv?.array;
  const limit = Math.cos((degrees * Math.PI) / 180);
  const faces = [];
  const at = new Map();
  const [A, B, C, N] = range(4).map(() => new THREE.Vector3());
  for (let i = 0; i < p.length; i += 9) {
    [A, B, C].forEach((x, k) => x.fromArray(p, i + k * 3));
    N.subVectors(B, A).cross(C.clone().sub(A));
    const area = N.length();
    if (area < 1e-10) continue;
    const f = { i, n: N.divideScalar(area).toArray(), keys: [], turn: [] };
    [[A, B, C], [B, C, A], [C, A, B]].forEach(([x, y, z], k) => {
      const key = [0, 1, 2].map((q) => Math.round(p[i + k * 3 + q] * 2e4)).join();
      f.keys.push(key);
      f.turn.push(area * y.clone().sub(x).angleTo(z.clone().sub(x)));
      if (!at.has(key)) at.set(key, []);
      at.get(key).push([f, k]);
    });
    faces.push(f);
  }
  const out = { position: [], normal: [], uv: uv ? [] : null };
  for (const f of faces)
    for (let k = 0; k < 3; k++) {
      N.set(0, 0, 0);
      for (const [h, j] of at.get(f.keys[k])) if (h.n[0] * f.n[0] + h.n[1] * f.n[1] + h.n[2] * f.n[2] > limit) N.addScaledVector(A.fromArray(h.n), h.turn[j]);
      N.normalize();
      out.position.push(p[f.i + k * 3], p[f.i + k * 3 + 1], p[f.i + k * 3 + 2]);
      out.normal.push(N.x, N.y, N.z);
      if (uv) out.uv.push(uv[(f.i / 3 + k) * 2], uv[(f.i / 3 + k) * 2 + 1]);
    }
  return out;
}

// Which way the tool marks run at every point.
function tooling(position, axis) {
  if (axis === -1) return null;
  if (axis !== undefined) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
    return position.map((_, i) => { const q = i % 3; const o = i - q; const [x, y] = [position[o + u], position[o + v]]; const r = Math.hypot(x, y) || 1; return q === u ? -y / r : q === v ? x / r : r === 1 && !x && !y ? 0.001 : 0; });
  }
  const size = [0, 1, 2].map((q) => { let [a, b] = [Infinity, -Infinity]; for (let i = q; i < position.length; i += 3) { a = Math.min(a, position[i]); b = Math.max(b, position[i]); } return b - a; });
  const long = size.indexOf(Math.max(...size));
  return position.map((_, i) => (i % 3 === long ? 1 : 0));
}

export const STILL = 0, TRAVEL = 1, PULSE = 2, SWAY = 3, SPIN = 4, ROCK = 5, BOB = 6, GLOW = 7;

// An object is an assembly of parts. A part knows how far it travels when the assembly comes apart (`ex`), when it
// seats (`order`, 0 first to 1 last) and how it moves once running (`move`: kind, turns a second, phase, amount).
export class Bench {
  parts = [];
  pieces = []; // { surface, part, position, normal, uv }
  frame = new THREE.Matrix4();

  // Everything `body` adds sits in this frame.
  within({ at = [0, 0, 0], rot = [0, 0, 0] }, body) {
    const keep = this.frame.clone();
    this.frame.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
    body();
    this.frame.copy(keep);
  }
  part({ ex = [0, 0, 0], order = 0, move = [STILL, 0, 0, 0], dir = [0, 1, 0], pivot = [0, 0, 0], alone = false } = {}) {
    const turn = (v) => new THREE.Vector3(...v).transformDirection(this.frame).multiplyScalar(Math.hypot(...v)).toArray();
    const spot = new THREE.Vector3(...pivot).applyMatrix4(this.frame).toArray();
    this.parts.push({ row: [...(Math.hypot(...ex) ? turn(ex) : ex), order, ...move, ...turn(dir), 0, ...spot, 0], alone });
  }
  // `small` things are shaded by what's round them but too slight to shade it in turn. `fine` is the longest edge a
  // triangle may have, for broad faces with things standing on them.
  add(surface, geometry, { at = [0, 0, 0], rot = [0, 0, 0], quat, scale = 1, smooth = 40, small = false, fine = Infinity } = {}) {
    const s = shade(geometry, smooth);
    const marks = s.uv ? null : tooling(s.position, geometry.userData.turned);
    const own = new THREE.Matrix4().compose(new THREE.Vector3(...at), quat ?? new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), Array.isArray(scale) ? new THREE.Vector3(...scale) : new THREE.Vector3(scale, scale, scale));
    const m = this.frame.clone().multiply(own);
    const n = new THREE.Matrix3().getNormalMatrix(m);
    const v = new THREE.Vector3();
    for (let i = 0; i < s.position.length; i += 3) {
      v.fromArray(s.position, i).applyMatrix4(m).toArray(s.position, i);
      v.fromArray(s.normal, i).applyMatrix3(n).normalize().toArray(s.normal, i);
      if (marks) v.fromArray(marks, i).transformDirection(m).toArray(marks, i);
    }
    this.pieces.push({ surface, part: this.parts.length - 1, small, fine, marks, ...s });
  }
  strut(surface, a, b, r, seg = 10) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    this.add(surface, rod(r, Math.hypot(...d), r * 0.3, seg), { at: a, quat: toward(d) });
  }
  // A cap screw, its head standing on the surface it holds, facing z.
  screw(at, r = 0.03, surface = "steel") {
    this.add(surface, dial([[0, 0], [r, 0], [r, r * 0.75], [r * 0.82, r], [r * 0.5, r], [r * 0.5, r * 0.5], [0, r * 0.5]], 12), { at, small: true });
  }
}
export const toward = (v) => new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(...v).normalize());
