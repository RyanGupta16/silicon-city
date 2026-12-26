"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { uDetail, uNight } from "./cityMaterial";
import { RISE_GLSL, uRise, uTime } from "./materials";
import { BOULEVARD, CORE, mulberry32, PARK, PLAZA_R, POOL, TOWER, type Plan } from "./plan";
import { rigState } from "./stations";

// What makes the city lived in: trees that stir, street lamps, people out walking, and traffic, driving on the left as
// it does in India. Cars and people are placed by the graphics card from their route and the time, so a thousand of
// them cost one draw call.

const paint = (g: THREE.BufferGeometry, r: number, gr: number, b: number, glow = 0) => {
  const n = g.attributes.position.count;
  const c = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) c.set([r, gr, b, glow], i * 4);
  g.setAttribute("aPart", new THREE.BufferAttribute(c, 4));
  g.deleteAttribute("uv");
  return g;
};
const flatBox = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z);

// a box without its underside, which nobody sees
const openBox = (w: number, h: number, d: number, x: number, y: number, z: number) => {
  const g = flatBox(w, h, d, x, y, z);
  for (const name of ["position", "normal", "uv"]) {
    const from = g.getAttribute(name);
    const size = from.itemSize;
    const all = Array.from(from.array);
    g.setAttribute(name, new THREE.Float32BufferAttribute([...all.slice(0, 18 * size), ...all.slice(24 * size)], size));
  }
  return g;
};
const lampGeometry = (h: number, w: number, x: number, y: number, z: number) => new THREE.PlaneGeometry(w, h).toNonIndexed().rotateY((Math.sign(x) * Math.PI) / 2).translate(x, y, z);

function carGeometry() {
  // white takes the paint colour; the fourth value marks lamps
  const cabin = openBox(0.031, 0.0085, 0.0205, -0.003, 0.0172, 0);
  const p = cabin.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.018) p.setXYZ(i, p.getX(i) * 0.76 - 0.001, p.getY(i), p.getZ(i) * 0.84);
  cabin.computeVertexNormals();
  return mergeGeometries([
    paint(openBox(0.06, 0.0095, 0.024, 0, 0.0082, 0), 1, 1, 1),
    paint(cabin, 0.03, 0.03, 0.034),
    ...[-0.0085, 0.0085].map((z) => paint(lampGeometry(0.0032, 0.0052, 0.0303, 0.0088, z), 1, 0.9, 0.72, 1)),
    ...[-0.0085, 0.0085].map((z) => paint(lampGeometry(0.0026, 0.006, -0.0303, 0.0096, z), 1, 0.07, 0.04, 0.55)),
  ])!;
}

const CLOTHES = ["#c9c4ba", "#8c8f96", "#3c4048", "#a4553f", "#6f7f6a", "#d8b36a", "#59627a"];
const PAINTS = ["#d9d7d2", "#b9b8b4", "#2a2b2d", "#1b1c1e", "#8d8f92", "#f1efe9", "#6d2a24", "#4a5058", "#c9a227"];

// Someone out for a walk, facing +x. The fourth value says which leg moves with which step.
function personGeometry() {
  const head = new THREE.OctahedronGeometry(0.0019, 0).translate(0, 0.0182, 0);
  const torso = openBox(0.0036, 0.0078, 0.0062, 0, 0.0126, 0);
  const p = torso.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.012) p.setZ(i, p.getZ(i) * 0.72);
  return mergeGeometries([
    paint(torso, 1, 1, 1),
    paint(head, 0.42, 0.27, 0.19),
    ...[-1, 1].map((side) => paint(openBox(0.0026, 0.009, 0.0021, 0, 0.0045, side * 0.0014), 0.07, 0.075, 0.09, side)),
  ])!;
}

type Trip = { from: [number, number]; to: [number, number]; phase: number; speed: number };

// People keep to the pavements and the park's paths; a few have stopped to look at the objects on the squares.
function walks(plan: Plan, few: boolean) {
  const rng = mulberry32(19);
  const list: Trip[] = [];
  const stroll = (from: [number, number], to: [number, number], gap: number) => {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const [ux, uz] = [(to[0] - from[0]) / len, (to[1] - from[1]) / len];
    for (let i = 0; i < len / gap; i++) {
      const [a, b] = rng() < 0.5 ? [from, to] : [to, from];
      const off = (rng() - 0.5) * 0.032;
      const at = (p: [number, number]): [number, number] => [p[0] - uz * off, p[1] + ux * off];
      list.push({ from: at(a), to: at(b), phase: rng(), speed: (0.022 + rng() * 0.012) / len });
    }
  };
  const gap = few ? 1 : 0.24;
  for (const s of plan.streets) {
    if (s.level !== 0) continue;
    const upright = s.x1 === s.x2;
    for (const side of [-1, 1]) {
      const off = side * (BOULEVARD / 2 + 0.032);
      stroll(upright ? [s.x1 + off, s.z1] : [s.x1, s.z1 + off], upright ? [s.x2 + off, s.z2] : [s.x2, s.z2 + off], gap);
    }
  }
  stroll([TOWER.x, PARK.z + 0.1], [TOWER.x, PARK.z + PARK.d - 0.1], gap * 0.5);
  stroll([PARK.x + 0.1, TOWER.z - 0.03], [PARK.x + PARK.w - 0.1, TOWER.z - 0.03], gap * 0.5);
  for (const z of [POOL.z - 0.12, POOL.z + POOL.d + 0.12]) stroll([POOL.x - 0.1, z], [POOL.x + POOL.w + 0.1, z], gap * 0.6);
  for (const p of plan.plazas)
    for (let i = 0; i < (few ? 4 : 14); i++) {
      const a = (Math.floor(rng() * 4) + 0.5 + (rng() - 0.5) * 0.34) * (Math.PI / 2); // the square's corners, clear of the plinth
      const r = PLAZA_R * (1.1 + rng() * 0.16);
      const at: [number, number] = [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r];
      list.push({ from: at, to: [p.x, p.z], phase: 0, speed: 0 });
    }
  return list;
}

function routes(plan: Plan, few: boolean) {
  const rng = mulberry32(77);
  const cars: Trip[] = [];
  const lane = (vertical: boolean, at: number, lo: number, hi: number, off: number, dir: number, gap: number, pace: number) => {
    const len = hi - lo;
    const n = Math.floor(len / gap);
    const [a, b] = dir > 0 ? [lo, hi] : [hi, lo];
    const p = (t: number): [number, number] => (vertical ? [at + off, t] : [t, at + off]);
    const speed = (pace * (0.85 + rng() * 0.3)) / len; // one pace per lane, so nobody drives through the car in front
    for (let i = 0; i < n; i++) if (rng() < 0.72) cars.push({ from: p(a), to: p(b), phase: (i + 0.15 + rng() * 0.6) / n, speed });
  };
  const all = plan.streets.filter((s) => s.level === 0);
  for (const s of all) {
    const vertical = s.x1 === s.x2;
    const [lo, hi] = vertical ? [Math.min(s.z1, s.z2), Math.max(s.z1, s.z2)] : [Math.min(s.x1, s.x2), Math.max(s.x1, s.x2)];
    // left-hand traffic: going +z keeps to +x, going +x keeps to -z
    for (const dir of [-1, 1]) for (const off of [0.105, 0.222]) lane(vertical, vertical ? s.x1 : s.z1, lo, hi, off * dir * (vertical ? 1 : -1), dir, few ? 0.7 : off > 0.2 ? 0.34 : 0.4, off > 0.2 ? 0.16 : 0.21);
  }
  for (const s of plan.streets) {
    if (s.level !== 1 || rng() < 0.25) continue;
    const vertical = s.x1 === s.x2;
    const [lo, hi] = vertical ? [s.z1, s.z2] : [s.x1, s.x2];
    if (hi - lo < 1.6) continue;
    for (const dir of [-1, 1]) lane(vertical, vertical ? s.x1 : s.z1, lo, hi, 0.032 * dir * (vertical ? 1 : -1), dir, few ? 1 : 0.5, 0.11);
  }
  // parked at the kerb
  if (!few)
    for (const s of plan.streets) {
      if (s.level === 0 || s.width < 0.19) continue;
      const vertical = s.x1 === s.x2;
      const [lo, hi] = vertical ? [s.z1, s.z2] : [s.x1, s.x2];
      for (const side of [-1, 1])
        for (let t = lo + 0.14; t < hi - 0.14; t += 0.078)
          if (rng() < 0.3) {
            const off = side * (s.width / 2 - 0.017);
            const p: [number, number] = vertical ? [s.x1 + off, t] : [t, s.z1 + off];
            cars.push({ from: p, to: vertical ? [p[0], p[1] + side] : [p[0] + side, p[1]], phase: 0, speed: 0 });
          }
    }
  return cars.filter((c) => Math.max(...c.from.map(Math.abs), ...c.to.map(Math.abs)) < CORE + 1);
}

// From far off nobody can be seen, so nobody is drawn.
function show(people: THREE.Object3D) {
  people.visible = rigState.distance < 24;
}

// Leaves, drawn per pixel: clumps that catch the light, and a ragged outline. It all fades as the tree gets small.
const LEAVES = /* glsl */ `
  varying vec4 vPart; varying vec3 vLeaf;
  float leafHash(vec3 p) { p = fract(p * 0.3183099 + 0.1) * 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float leaves(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    vec2 e = vec2(0.0, 1.0);
    return mix(mix(mix(leafHash(i), leafHash(i + e.yxx), f.x), mix(leafHash(i + e.xyx), leafHash(i + e.yyx), f.x), f.y),
      mix(mix(leafHash(i + e.xxy), leafHash(i + e.yxy), f.x), mix(leafHash(i + e.xyy), leafHash(i + e.yyy), f.x), f.y), f.z);
  }
  void foliage(inout vec3 n, inout vec3 tone, vec3 eye) {
    float near = 1.0 - smoothstep(0.05, 0.32, length(fwidth(vLeaf)));
    if (vPart.r < 0.5 || near <= 0.0) return;
    vec3 q = vLeaf * 4.2;
    float clump = leaves(q);
    float fine = leaves(vLeaf * 13.0);
    vec3 dent = vec3(leaves(q + vec3(0.35, 0.0, 0.0)), leaves(q + vec3(0.0, 0.35, 0.0)), leaves(q + vec3(0.0, 0.0, 0.35))) - clump;
    float rim = 1.0 - abs(dot(n, eye));
    if (fine * 0.6 + clump * 0.4 < (rim * rim * 0.72 - 0.06) * near) discard;
    n = normalize(n - (dent * 2.6 + (fine - 0.5) * 0.5) * near);
    tone *= mix(1.0, 0.4 + 0.75 * clump + 0.45 * fine, near);
  }
`;

const DRIVE = /* glsl */ `
  attribute vec4 aRoute; attribute vec2 aTrip; attribute vec4 aPart; uniform float uTime; uniform float uRise; uniform float uDetail;
  varying vec4 vPart;
  vec2 heading() { return normalize(aRoute.zw - aRoute.xy); }
  vec3 drive(vec3 p) {
    float len = length(aRoute.zw - aRoute.xy);
    float s = fract(aTrip.x + uTime * aTrip.y);
    vec2 h = heading();
    vec2 at = aRoute.xy + h * len * s;
    #ifdef WALKS
      p.x += aPart.a * sin(uTime * 6.0 + aTrip.x * 90.0) * step(0.00001, aTrip.y) * max(0.0, 0.009 - p.y) * 0.55;
    #endif
    p *= aTrip.y == 0.0 ? 1.0 : smoothstep(0.0, 0.14, s * len) * smoothstep(0.0, 0.14, (1.0 - s) * len);
    p *= smoothstep(0.86, 1.0, uRise) * smoothstep(0.86, 1.0, uDetail);
    return vec3(at.x + h.x * p.x - h.y * p.z, p.y + 0.006, at.y + h.y * p.x + h.x * p.z);
  }
`;

export default function StreetLife({ plan, few }: { plan: Plan; few: boolean }) {
  const root = useRef<THREE.Group>(null);
  const kit = useMemo(() => {
    const shared = { uTime, uRise, uDetail, uNight };
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const c = new THREE.Color();
    const rng = mulberry32(5);

    // trees: a trunk and one uneven crown, lighter at the top; the leaves are the shader's
    const crown = new THREE.IcosahedronGeometry(1, few ? 0 : 1);
    const p = crown.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 0.86 + 0.22 * Math.sin(v.x * 7.1 + 1.3) * Math.sin(v.y * 6.3) * Math.cos(v.z * 5.7 + 0.4);
      p.setXYZ(i, v.x * k, v.y * k * 1.08 + 1.72, v.z * k);
    }
    const round = crown.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      v.set(p.getX(i), p.getY(i) - 1.72, p.getZ(i)).normalize();
      round.setXYZ(i, v.x, v.y, v.z);
    }
    const shade = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) shade.set([1, 1, 1, 0.55 + 0.3 * (p.getY(i) - 1)], i * 4);
    crown.setAttribute("aPart", new THREE.BufferAttribute(shade, 4));
    crown.deleteAttribute("uv");
    const trunk = paint(new THREE.CylinderGeometry(0.09, 0.13, 1, 5, 1, true).toNonIndexed().translate(0, 0.5, 0), 0.16, 0.11, 0.08, 1);
    const tree = mergeGeometries([crown, trunk])!;
    const leaf = new THREE.MeshStandardMaterial({ roughness: 0.9 });
    const sway = (shader: THREE.WebGLProgramParametersWithUniforms) => {
      Object.assign(shader.uniforms, shared);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${RISE_GLSL}\nattribute vec4 aPart; varying vec4 vPart; varying vec3 vLeaf; uniform float uTime;`)
        .replace(
          "#include <begin_vertex>",
          /* glsl */ `vec3 transformed = position; vPart = aPart; vLeaf = position + instanceMatrix[3].xyz * 7.0;
          transformed *= smoothstep(0.3, 1.0, riseAt(instanceMatrix[3].xz));
          transformed.x += sin(uTime * 1.3 + instanceMatrix[3].x * 9.0 + instanceMatrix[3].z * 5.0) * 0.05 * position.y;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\n${LEAVES}`)
        .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = vPart.r > 0.5 ? diffuseColor.rgb * vPart.a : vPart.rgb;")
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nfoliage(normal, diffuseColor.rgb, normalize(vViewPosition));");
    };
    leaf.onBeforeCompile = sway;
    const GREENS = ["#6f8a4a", "#5c7a42", "#7f9450", "#4f6e42", "#8a9a55", "#a08a4a"];
    const trees = new THREE.InstancedMesh(tree, leaf, plan.trees.length);
    plan.trees.forEach((t, i) => {
      const h = t.r * (0.85 + t.seed * 0.4);
      trees.setMatrixAt(i, m.compose(v.set(t.x, 0.012, t.z), q.setFromAxisAngle(s.set(0, 1, 0), t.seed * 6.28), new THREE.Vector3(t.r, h, t.r)));
      trees.setColorAt(i, c.set(GREENS[Math.floor(t.seed * 5.99)]).multiplyScalar(0.8 + rng() * 0.35));
    });
    const treeShade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    treeShade.onBeforeCompile = sway;
    trees.customDepthMaterial = treeShade;
    trees.castShadow = trees.receiveShadow = true;

    // lamps
    const post = mergeGeometries([paint(flatBox(0.0045, 0.078, 0.0045, 0, 0.039, 0), 0.05, 0.05, 0.05), paint(flatBox(0.017, 0.007, 0.012, 0, 0.081, 0), 1, 0.7, 0.4, 1)])!;
    const iron = new THREE.MeshStandardMaterial({ roughness: 0.6 });
    iron.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, shared);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${RISE_GLSL}\nattribute vec4 aPart; varying vec4 vPart;`)
        .replace("#include <begin_vertex>", "vec3 transformed = position * smoothstep(0.5, 1.0, riseAt(instanceMatrix[3].xz)); vPart = aPart;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec4 vPart; uniform float uNight;")
        .replace("#include <color_fragment>", "diffuseColor.rgb = vPart.rgb;")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vPart.rgb * vPart.a * 3.2 * uNight;");
    };
    const lamps = new THREE.InstancedMesh(post, iron, plan.lamps.length);
    plan.lamps.forEach((l, i) => lamps.setMatrixAt(i, m.makeTranslation(l.x, 0.01, l.z)));

    // traffic
    const list = routes(plan, few);
    const body = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.25 });
    body.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, shared);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${DRIVE}`)
        .replace("#include <beginnormal_vertex>", "vec2 hd = heading(); vec3 objectNormal = vec3(hd.x * normal.x - hd.y * normal.z, normal.y, hd.y * normal.x + hd.x * normal.z);")
        .replace("#include <begin_vertex>", "vec3 transformed = drive(position); vPart = vec4(aPart.rgb, aTrip.y == 0.0 ? 0.0 : aPart.a);");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec4 vPart; uniform float uNight;")
        .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = vPart.r > 0.99 && vPart.g > 0.95 ? diffuseColor.rgb : vPart.rgb * 0.5;")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vPart.rgb * vPart.a * 3.6 * (0.35 + 0.65 * uNight);");
    };
    const cars = new THREE.InstancedMesh(carGeometry(), body, list.length);
    const none = new THREE.Matrix4();
    const route = (mesh: THREE.InstancedMesh, trips: Trip[], colours: string[]) => {
      mesh.geometry.setAttribute("aRoute", new THREE.InstancedBufferAttribute(new Float32Array(trips.flatMap((x) => [...x.from, ...x.to])), 4));
      mesh.geometry.setAttribute("aTrip", new THREE.InstancedBufferAttribute(new Float32Array(trips.flatMap((x) => [x.phase, x.speed])), 2));
      trips.forEach((_, i) => {
        mesh.setMatrixAt(i, none);
        mesh.setColorAt(i, c.set(colours[Math.floor(rng() ** 1.4 * colours.length)]));
      });
      mesh.receiveShadow = true;
    };
    route(cars, list, PAINTS);

    // people: the same trips on foot
    const crowd = walks(plan, few);
    const cloth = new THREE.MeshStandardMaterial({ roughness: 0.85 });
    cloth.defines = { ...cloth.defines, WALKS: "" };
    cloth.onBeforeCompile = (shader, gl) => {
      body.onBeforeCompile(shader, gl);
      shader.fragmentShader = shader.fragmentShader.replace(/totalEmissiveRadiance \+=[^;]+;/, "totalEmissiveRadiance += diffuseColor.rgb * 0.5 * uNight;"); // the lamps are only painted on the ground
    };
    const people = new THREE.InstancedMesh(personGeometry(), cloth, crowd.length);
    route(people, crowd, CLOTHES);

    const all = [trees, lamps, cars, people];
    all.forEach((x) => {
      x.frustumCulled = false;
      x.raycast = () => {};
    });
    return { all, people, trash: [leaf, treeShade, iron, body, cloth] };
  }, [plan, few]);

  useLayoutEffect(() => {
    const g = root.current!;
    g.add(...kit.all);
    return () => {
      g.remove(...kit.all);
      kit.all.forEach((x) => (x.geometry.dispose(), x.dispose()));
      kit.trash.forEach((x) => x.dispose());
    };
  }, [kit]);
  useFrame(() => show(kit.people));
  return <group ref={root} />;
}
