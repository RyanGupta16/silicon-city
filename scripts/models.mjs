// Models the project objects and writes public/models/exhibits.bin. Run: npm run models
//
// scripts/models/objects.mjs describes each object as an assembly of machined parts. Here each one is given its soft
// shading, worked out by casting rays from every point of its surface, then a light version for seeing it from afar,
// and all of them are packed into one zipped file that src/scene/Exhibits.tsx unpacks. Every part's motion is a row in
// a table the graphics card reads, so an assembly of 300 parts still draws in two calls: solid and glass.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { deserialize, serialize } from "node:v8";
import { gzipSync } from "node:zlib";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import { OBJECTS, SHARED } from "./models/objects.mjs";
import { Bench, range } from "./models/stock.mjs";
import { tracer } from "./models/tracer.mjs";

const SPAN = 4.5; // positions are stored as fractions of this
const GLASS = new Set(["glass", "tint"]);

// ---------- soft shading ----------
// Points shared by the triangles that agree about them. `uv` places a print; on metal it's the way the tool marks run.
const NONE = [0, 0];
class Mesh {
  p = []; n = []; uv = []; s = []; k = []; ao = []; fine = []; index = [];
  known = new Map();
  point(p, n, uv, s, k, fine, ao = 1) {
    const key = [...p.map((x) => Math.round(x * 2e4)), ...n.map((x) => Math.round(x * 400)), ...uv.map((x) => Math.round(x * 120)), s, k].join();
    let at = this.known.get(key);
    if (at === undefined) {
      at = this.p.length;
      this.known.set(key, at);
      this.p.push(p); this.n.push(n); this.uv.push(uv); this.s.push(s); this.k.push(k); this.fine.push(fine); this.ao.push(ao);
    }
    return at;
  }
}

const FLOOR = [-6, 0, -6, 6, 0, 6, 6, 0, -6, -6, 0, -6, -6, 0, 6, 6, 0, 6];
function shadeMesh(mesh, { parts, pieces }) {
  const solid = pieces.filter((p) => !p.small && !GLASS.has(p.surface));
  const whole = tracer([...solid.filter((p) => !parts[p.part].alone).flatMap((p) => p.position), ...FLOOR]);
  const own = new Map(); // parts that turn on their own aren't shaded by what they happen to stand beside
  parts.forEach((p, k) => p.alone && own.set(k, tracer(solid.filter((q) => q.part === k).flatMap((q) => q.position))));
  const look = (p, n, k) => (own.get(k) ?? whole)(p, n);
  mesh.p.forEach((p, i) => (mesh.ao[i] = look(p, mesh.n[i], mesh.k[i])));

  // Where the shade changes faster than the triangles can follow, the triangles are split.
  const spot = (i) => mesh.p[i].map((x) => Math.round(x * 2e4)).join();
  for (let pass = 0; pass < 5; pass++) {
    const edges = new Map();
    const middle = new Map();
    const between = (a, b) => {
      const id = a < b ? a * 1e7 + b : b * 1e7 + a;
      if (!middle.has(id)) {
        const n = mesh.n[a].map((x, q) => x + mesh.n[b][q]);
        const len = Math.hypot(...n) || 1;
        const m = { p: mesh.p[a].map((x, q) => (x + mesh.p[b][q]) / 2), n: n.map((x) => x / len), uv: mesh.uv[a].map((x, q) => (x + mesh.uv[b][q]) / 2), k: mesh.k[a], s: mesh.s[a] };
        m.ao = look(m.p, m.n, m.k);
        middle.set(id, m);
      }
      return middle.get(id);
    };
    const name = (a, b) => { const [x, y] = [spot(a), spot(b)]; return x < y ? `${x}|${y}` : `${y}|${x}`; };
    for (let i = 0; i < mesh.index.length; i += 3)
      for (let j = 0; j < 3; j++) {
        const [a, b] = [mesh.index[i + j], mesh.index[i + ((j + 1) % 3)]];
        const long = Math.hypot(...mesh.p[a].map((x, q) => x - mesh.p[b][q]));
        if (long < 0.09) continue;
        const e = name(a, b);
        if (long > mesh.fine[a]) { edges.set(e, true); continue; }
        if (edges.get(e)) continue;
        edges.set(e, Math.abs(between(a, b).ao - (mesh.ao[a] + mesh.ao[b]) / 2) > (long > 0.3 ? 0.07 : 0.11));
      }
    const next = [];
    let split = 0;
    for (let i = 0; i < mesh.index.length; i += 3) {
      const v = [0, 1, 2].map((j) => mesh.index[i + j]);
      const m = [0, 1, 2].map((j) => {
        const [a, b] = [v[j], v[(j + 1) % 3]];
        if (!edges.get(name(a, b))) return -1;
        const c = between(a, b);
        return mesh.point(c.p, c.n, c.uv, c.s, c.k, mesh.fine[a], c.ao);
      });
      const cuts = m.filter((x) => x >= 0).length;
      split += cuts > 0;
      if (cuts === 0) next.push(...v);
      else if (cuts === 3) next.push(v[0], m[0], m[2], m[0], v[1], m[1], m[2], m[1], v[2], m[0], m[1], m[2]);
      else {
        const r = cuts === 1 ? m.findIndex((x) => x >= 0) : (m.findIndex((x) => x < 0) + 1) % 3; // turn it so the pattern below fits
        const [a, b, c] = [v[r], v[(r + 1) % 3], v[(r + 2) % 3]];
        const [ab, bc] = [m[r], m[(r + 1) % 3]];
        if (cuts === 1) next.push(a, ab, c, ab, b, c);
        else next.push(a, ab, c, ab, bc, c, ab, b, bc);
      }
    }
    mesh.index = next;
    if (!split) break;
  }
}

// ---------- packing ----------
const octahedral = ([x, y, z]) => {
  const s = Math.abs(x) + Math.abs(y) + Math.abs(z);
  const [a, b] = [x / s, y / s];
  return z >= 0 ? [a, b] : [(1 - Math.abs(b)) * (a >= 0 ? 1 : -1), (1 - Math.abs(a)) * (b >= 0 ? 1 : -1)];
};
// Neighbouring numbers are alike, so each is stored as its difference from the last, a byte at a time: that zips well.
function stream(values, bytes) {
  const out = new Uint8Array(values.length * bytes);
  let last = 0;
  values.forEach((v, i) => {
    const d = v - last;
    const code = d < 0 ? -2 * d - 1 : 2 * d;
    for (let b = 0; b < bytes; b++) out[i + b * values.length] = (code >> (8 * b)) & 255;
    last = v;
  });
  return out;
}
async function pack(mesh, light) {
  await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready]);
  let index = Uint32Array.from(mesh.index);
  const [remap, unique] = MeshoptEncoder.reorderMesh(index, true, false);
  const order = [];
  remap.forEach((to, from) => to !== 0xffffffff && (order[to] = from));
  if (order.length !== unique) throw new Error("lost some points");
  let far = new Uint32Array();
  if (light) {
    [far] = MeshoptSimplifier.simplify(index, Float32Array.from(order.flatMap((i) => mesh.p[i])), 3, Math.floor((index.length * light) / 3) * 3, 0.005, []);
  }
  return { mesh, order, index, far };
}

async function build(d) {
  const bench = new Bench();
  OBJECTS[d](bench);
  const surfaces = [];
  const solid = new Mesh();
  const glass = new Mesh();
  for (const { surface, part, fine, position, normal, uv, marks } of bench.pieces) {
    if (!surfaces.includes(surface)) surfaces.push(surface);
    const s = surfaces.indexOf(surface);
    const mesh = GLASS.has(surface) ? glass : solid;
    for (let i = 0; i < position.length; i += 9) {
      const v = [0, 1, 2].map((k) => {
        const at = i + k * 3;
        const c = at / 3;
        // a direction folded onto a square, clear of 0, which stands for none
        const more = uv ? [uv[c * 2], uv[c * 2 + 1]] : marks ? octahedral(marks.slice(at, at + 3)).map((x) => (1 + (x * 0.5 + 0.5) * 254) / 255) : NONE;
        return mesh.point(position.slice(at, at + 3), normal.slice(at, at + 3), more, s, part, fine);
      });
      if (new Set(v).size === 3) mesh.index.push(...v);
    }
  }
  shadeMesh(solid, bench);
  const reach = Math.max(...[...solid.p, ...glass.p].flat().map(Math.abs));
  if (reach > SPAN) throw new Error(`${OBJECTS[d].name} is larger than SPAN`);
  const meshes = [];
  for (const [mesh, isGlass] of [[solid, false], [glass, true]]) {
    if (!mesh.index.length) continue;
    const { order, index, far } = await pack(mesh, isGlass ? 0.3 : 0.2);
    const i16 = (x) => Math.round((x / SPAN) * 32767);
    const oct = order.map((i) => octahedral(mesh.n[i]).map((x) => Math.round(x * 32767)));
    const streams = [
      ...[0, 1, 2].map((q) => stream(order.map((i) => i16(mesh.p[i][q])), 3)),
      stream(order.map((i) => mesh.k[i]), 3),
      ...[0, 1].map((q) => stream(oct.map((n) => n[q]), 3)),
      stream(order.map((i) => Math.round(mesh.ao[i] * 255)), 2),
      stream(order.map((i) => mesh.s[i]), 2),
      ...[0, 1].map((q) => stream(order.map((i) => Math.round(mesh.uv[i][q] * 255)), 2)),
      stream([...index], 3),
      stream([...far], 3),
    ];
    meshes.push({ glass: isGlass, points: order.length, near: index.length, far: far.length, data: Buffer.concat(streams) });
  }
  return { surfaces, parts: bench.parts.map((p) => p.row.map((x) => +x.toFixed(4))), meshes };
}

// Casting the rays takes a while, so an object that hasn't changed since last time isn't built again.
async function kept(d, make) {
  const folder = new URL("../node_modules/.cache/models/", import.meta.url);
  const tools = ["models.mjs", "models/stock.mjs", "models/tracer.mjs", "models/world.mjs"].map((f) => readFileSync(new URL(f, import.meta.url)));
  const hash = createHash("sha1").update(Buffer.concat(tools)).update([OBJECTS[d], ...SHARED].join()).digest("hex").slice(0, 16);
  const file = new URL(`${OBJECTS[d].name}-${hash}`, folder);
  try {
    return deserialize(readFileSync(file));
  } catch {
    const result = await make();
    mkdirSync(folder, { recursive: true });
    writeFileSync(file, serialize(result));
    return result;
  }
}

if (!isMainThread) build(workerData).then((x) => parentPort.postMessage(x));
else {
  const started = performance.now();
  const results = [];
  const queue = range(OBJECTS.length);
  const run = async () => {
    while (queue.length) {
      const d = queue.shift();
      results[d] = await kept(d, () => new Promise((done, fail) => new Worker(new URL(import.meta.url), { workerData: d }).once("message", done).once("error", fail)));
      const [n, v] = ["near", "points"].map((k) => results[d].meshes.reduce((sum, m) => sum + m[k], 0));
      console.log(`${OBJECTS[d].name.padEnd(13)} ${String(results[d].parts.length).padStart(4)} parts ${(n / 3).toLocaleString().padStart(8)} triangles (${(results[d].meshes.reduce((sum, m) => sum + m.far, 0) / 3).toLocaleString()} from afar) ${v.toLocaleString().padStart(7)} points`);
    }
  };
  await Promise.all(range(5).map(run));
  // one list of parts and one of surfaces for them all
  const head = { span: SPAN, parts: [], objects: [] };
  const data = [];
  for (const { surfaces, parts, meshes } of results) {
    head.objects.push({ first: head.parts.length, surfaces, meshes: meshes.map(({ glass, points, near, far }) => ({ glass, points, near, far })) });
    head.parts.push(...parts);
    data.push(...meshes.map((m) => m.data));
  }
  const text = Buffer.from(JSON.stringify(head));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(text.length);
  // zipped here because hosts rarely compress unknown files themselves
  const zipped = gzipSync(Buffer.concat([size, text, ...data]), { level: 9 });
  writeFileSync(new URL("../public/models/exhibits.bin", import.meta.url), zipped);
  console.log(`exhibits.bin: ${head.parts.length} parts, ${(zipped.length / 1e6).toFixed(2)} MB, ${((performance.now() - started) / 1000).toFixed(0)} s`);
}
