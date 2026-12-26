// How open to the light each point of a surface is, found by casting rays from it. Triangles are kept in a tree of
// boxes, so a ray only meets the few it might hit.
const REACH = 1.5; // how far away something can be and still shade a point
const RAYS = 64;
const DIRECTIONS = Float32Array.from({ length: RAYS * 3 }, (_, k) => {
  const i = Math.floor(k / 3);
  const [u, a] = [(i + 0.5) / RAYS, ((i * 0.618034) % 1) * Math.PI * 2]; // spread evenly, weighted toward the normal
  return [Math.cos(a) * Math.sqrt(u), Math.sin(a) * Math.sqrt(u), Math.sqrt(1 - u)][k % 3];
});

// `triangles`: nine numbers each. Gives back a function from a point and its normal to 0 (shut in) … 1 (open).
export function tracer(triangles) {
  const count = triangles.length / 9;
  const order = Uint32Array.from({ length: count }, (_, i) => i);
  const low = new Float32Array(count * 3);
  const high = new Float32Array(count * 3);
  for (let i = 0; i < count; i++)
    for (let q = 0; q < 3; q++) {
      const [a, b, c] = [triangles[i * 9 + q], triangles[i * 9 + 3 + q], triangles[i * 9 + 6 + q]];
      low[i * 3 + q] = Math.min(a, b, c);
      high[i * 3 + q] = Math.max(a, b, c);
    }
  // a node: its box, then either its first child (count 0) or its first triangle and how many
  const box = new Float32Array(count * 12);
  const link = new Uint32Array(count * 4);
  let nodes = 1;
  const middle = (t, q) => (low[t * 3 + q] + high[t * 3 + q]) / 2;
  const grow = (node, from, to) => {
    const o = node * 6;
    box.fill(Infinity, o, o + 3);
    box.fill(-Infinity, o + 3, o + 6);
    for (let i = from; i < to; i++)
      for (let q = 0; q < 3; q++) {
        box[o + q] = Math.min(box[o + q], low[order[i] * 3 + q]);
        box[o + 3 + q] = Math.max(box[o + 3 + q], high[order[i] * 3 + q]);
      }
    // split where it leaves the least surface to hit, trying twelve places along each axis
    let best = { cost: to - from, axis: -1, at: 0 };
    const area = (b) => { const [x, y, z] = [b[3] - b[0], b[4] - b[1], b[5] - b[2]]; return x * y + y * z + z * x; };
    const whole = area(box.subarray(o, o + 6)) || 1e-9;
    if (to - from > 4)
      for (let q = 0; q < 3; q++) {
        let [a, z] = [Infinity, -Infinity];
        for (let i = from; i < to; i++) { const m = middle(order[i], q); a = Math.min(a, m); z = Math.max(z, m); }
        if (z - a < 1e-6) continue;
        const bins = Array.from({ length: 12 }, () => ({ n: 0, b: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity] }));
        const join = (b, l, h) => { for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], l[k]); b[3 + k] = Math.max(b[3 + k], h[k]); } };
        for (let i = from; i < to; i++) {
          const t = order[i];
          const bin = bins[Math.min(11, Math.floor(((middle(t, q) - a) / (z - a)) * 12))];
          bin.n++;
          join(bin.b, low.subarray(t * 3, t * 3 + 3), high.subarray(t * 3, t * 3 + 3));
        }
        for (let k = 1; k < 12; k++) {
          const [l, r] = [bins.slice(0, k), bins.slice(k)].map((side) => side.reduce((s, x) => { if (x.n) { s.n += x.n; join(s.b, x.b, x.b.slice(3)); } return s; }, { n: 0, b: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity] }));
          if (!l.n || !r.n) continue;
          const cost = 0.8 + (area(l.b) * l.n + area(r.b) * r.n) / whole;
          if (cost < best.cost) best = { cost, axis: q, at: a + ((z - a) * k) / 12 };
        }
      }
    if (best.axis < 0) { link[node * 2] = from; link[node * 2 + 1] = to - from; return; }
    let i = from;
    let j = to - 1;
    while (i <= j) {
      if (middle(order[i], best.axis) < best.at) i++;
      else { const x = order[i]; order[i] = order[j]; order[j--] = x; }
    }
    if (i === from || i === to) i = (from + to) >> 1;
    const child = nodes;
    nodes += 2;
    link[node * 2] = child;
    link[node * 2 + 1] = 0;
    grow(child, from, i);
    grow(child + 1, i, to);
  };
  grow(0, 0, count);
  // the triangles in the order the tree meets them, as a corner and two edges
  const tri = new Float32Array(count * 9);
  order.forEach((t, i) => {
    for (let q = 0; q < 3; q++) {
      tri[i * 9 + q] = triangles[t * 9 + q];
      tri[i * 9 + 3 + q] = triangles[t * 9 + 3 + q] - triangles[t * 9 + q];
      tri[i * 9 + 6 + q] = triangles[t * 9 + 6 + q] - triangles[t * 9 + q];
    }
  });

  const stack = new Uint32Array(64);
  const enter = (node, ox, oy, oz, ix, iy, iz, far) => {
    const o = node * 6;
    const ax = (box[o] - ox) * ix, bx = (box[o + 3] - ox) * ix;
    const ay = (box[o + 1] - oy) * iy, by = (box[o + 4] - oy) * iy;
    const az = (box[o + 2] - oz) * iz, bz = (box[o + 5] - oz) * iz;
    const near = Math.max(Math.min(ax, bx), Math.min(ay, by), Math.min(az, bz), 0);
    return near <= Math.min(Math.max(ax, bx), Math.max(ay, by), Math.max(az, bz), far) ? near : Infinity;
  };
  const cast = (ox, oy, oz, dx, dy, dz) => {
    const [ix, iy, iz] = [1 / (dx || 1e-12), 1 / (dy || 1e-12), 1 / (dz || 1e-12)];
    let far = REACH;
    let top = 0;
    stack[top++] = 0;
    while (top) {
      const node = stack[--top];
      const n = link[node * 2 + 1];
      const first = link[node * 2];
      if (n) {
        for (let i = first; i < first + n; i++) {
          const o = i * 9;
          const e1x = tri[o + 3], e1y = tri[o + 4], e1z = tri[o + 5], e2x = tri[o + 6], e2y = tri[o + 7], e2z = tri[o + 8];
          const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
          const det = e1x * px + e1y * py + e1z * pz;
          if (Math.abs(det) < 1e-12) continue;
          const inv = 1 / det;
          const tx = ox - tri[o], ty = oy - tri[o + 1], tz = oz - tri[o + 2];
          const u = (tx * px + ty * py + tz * pz) * inv;
          if (u < 0 || u > 1) continue;
          const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
          const v = (dx * qx + dy * qy + dz * qz) * inv;
          if (v < 0 || u + v > 1) continue;
          const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
          if (t > 1e-5 && t < far) far = t;
        }
        continue;
      }
      const a = enter(first, ox, oy, oz, ix, iy, iz, far);
      const b = enter(first + 1, ox, oy, oz, ix, iy, iz, far);
      // the nearer box last, so it's looked into first
      if (a < b) { if (b < Infinity) stack[top++] = first + 1; stack[top++] = first; }
      else { if (a < Infinity) stack[top++] = first; if (b < Infinity) stack[top++] = first + 1; }
    }
    return far;
  };

  return ([px, py, pz], [nx, ny, nz]) => {
    // a frame around the normal (Duff et al., 2017)
    const s = nz >= 0 ? 1 : -1;
    const a = -1 / (s + nz);
    const b = nx * ny * a;
    const [tx, ty, tz, ux, uy, uz] = [1 + s * nx * nx * a, s * b, -s * nx, b, s + ny * ny * a, -ny];
    let open = 0;
    for (let i = 0; i < RAYS * 3; i += 3) {
      const [x, y, z] = [DIRECTIONS[i], DIRECTIONS[i + 1], DIRECTIONS[i + 2]];
      const t = cast(px + nx * 0.006, py + ny * 0.006, pz + nz * 0.006, tx * x + ux * y + nx * z, ty * x + uy * y + ny * z, tz * x + uz * y + nz * z);
      open += t < REACH ? (t / REACH) ** 0.8 : 1;
    }
    return open / RAYS;
  };
}
