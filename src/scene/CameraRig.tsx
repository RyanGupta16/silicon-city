"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { uAtlas, uDetail, uKind, uLit, uNight, uRest } from "./cityMaterial";
import { free, listen, onExplore, setFree } from "./explore";
import { ease, uHouse, uRise, uTime } from "./materials";
import { DROP } from "./Package";
import { AVENUE_X, FILES, TOWER, type Plan } from "./plan";
import { getStops, isWide, measureStops, prefersReducedMotion, rigState } from "./stations";

// The camera follows one curve through every stop. Position, aim, lens, focus, light and the lid of the processor are
// seventeen numbers that run along it together, and their speed carries through each stop, so the picture never halts and
// restarts. It eases off at the stops that have something to read. The scroll position is where the camera should be; a
// spring takes it there.

// x y z of the camera, x y z of the point it looks at, field of view, shift right and up (to make room for copy),
// night, how tall the buildings stand, how finished they look, the height of the lid, roll, blur away from the point
// it looks at, how far the package is pulled apart, and how bright the lights over the board are
type Pose = number[];
const N = 17;
type Shot = { pose: Pose; pace: number }; // pace: speed through the stop, against the average
type Set = { night?: number; pace?: number; rise?: number; detail?: number; lid?: number; roll?: number; blur?: number; apart?: number; house?: number };

const OFF = 60; // the lid, out of the way
const shot = (p: [number, number, number], t: [number, number, number], fov: number, sx: number, sy: number, { night = 0.9, pace = 0.45, rise = 1, detail = 1, lid = OFF, roll = 0, blur = 0.3, apart = 0, house = 0.4 }: Set = {}): Shot => ({
  pose: [...p, ...t, fov, sx, sy, night, rise, detail, lid, roll, blur, apart, house],
  pace,
});

function buildShots(plan: Plan, tall: boolean, aspect: number): Record<string, Shot> {
  // on a phone the subject sits above the copy, and the camera stands further back
  const k = tall ? 1.5 : 1;
  const sx = tall ? 0 : 1;
  const up = tall ? 0.2 : 0;
  const far = tall ? 2.2 : 1;
  // beside the list the whole city has to fit: the squarer the window, the further back and to the right it stands
  const fit = tall ? 1 : Math.max(1, 2.05 / aspect - 0.19);
  const over = (fit - 1) * 0.07;
  const x = AVENUE_X;
  const shots: Record<string, Shot> = {
    // the opening: a closed processor, a look along its edge as the lid lifts, then in underneath it to the city
    hero: shot(tall ? [-34, 38, 66] : [-18, 18.5, 32], [tall ? 0.6 : 1.6, 0.2, 0.2], 31, 0.18 * sx, tall ? 0.262 : 0, { night: 0.5, rise: 0, lid: 0, blur: 0.5, house: 0.7 }),
    seam: tall ? shot([-25, 5.4, 32], [-2, 1.4, 11], 30, 0, 0.2, { night: 0.8, rise: 0, lid: 0.62, blur: 0.8, roll: 0.03, pace: 0.6 }) : shot([-17.5, 2.7, 24.5], [-4.4, 1.05, 11.6], 27, 0.2, 0, { night: 1, rise: 0, lid: 0.62, blur: 0.8, roll: 0.05, pace: 0.6 }),
    mouth: tall ? shot([x, 3.1, 21.5], [x, 1.5, 0], 44, 0, up * 0.75, { night: 1, rise: 0.95, lid: 5, blur: 0.42, pace: 0.7 }) : shot([x, 2.6, 19], [x, 1.6, 0], 40, 0.2, -0.05, { night: 1, rise: 0.95, lid: 5, blur: 0.42, pace: 0.7 }),
    avenue: shot([x, 0.72, 10.1], [x, 1.25, 0], 42, 0.12 * sx, up * 0.6, { night: 1, pace: 0.6, lid: 34, blur: 0.18 }),
    // straight up from the street, as a crane would, so no tower ever crowds the lens
    rise: shot([x, 8.4, 12.6 * k], [x, 1.1, 0.4], 37, 0.12 * sx, up, { night: 0.95, pace: 1, blur: 0.12 }),
    index: tall ? shot([-34, 72, 66], [0, 0, 0], 34, 0, 0.29, { night: 1, blur: 0, house: 0.16 }) : shot([-14.6 * fit, 26.5 * fit, 37.8 * fit], [0, 0, 0.4], 34, 0.21 + over, -0.01, { night: 1, blur: 0, house: 0.16 }),
    // how the site is made: the whole thing drawn apart, layer by layer; then the code itself, by language
    layers: shot([-38 * far, 21.3 * far, 51.2 * far], [0, 0.9, 0], 30, 0.17 * sx, tall ? 0.27 : 0, { night: 0.7, lid: 8.4, blur: 0.12, apart: 1, house: 0.75 }),
    code: shot(tall ? [-21.9, 57, 42.6] : [-14.6 * fit, 38 * fit, 28.4 * fit], [0, 0, 0.4], 34, (0.215 + over) * sx, up, { night: 0.95, blur: 0, house: 0.16 }),
    about: shot([-9.5 * k, 6.4 * k, 8.4 * k], [TOWER.x, 1.7, TOWER.z], 30, 0.22 * sx, up, { night: 0.8, blur: 0.5 }),
    contact: shot(tall ? [-50, 74, 88] : [-24, 34, 41], [0.6, 0, 0], 31, 0.17 * sx, tall ? 0.29 : 0.01, { night: 0.4, rise: 0, lid: 0, blur: 0.4, house: 0.7 }),
    "r-hero": shot([-17 * k, 9.5 * k, 22 * k], [0, 0.8, 0], 28, 0.21 * sx, up, { night: 0.85, blur: 0.4 }),
    "r-body": shot([10 * k, 31 * k, 21 * k], [0, 0, 0], 30, 0.23 * sx, up, { night: 0.7, blur: 0.4 }),
  };
  // round the ring: outside the city's edge, looking in over each project's square
  plan.plazas.forEach((p, i) => {
    const [cx, cz] = [Math.cos(p.heading), Math.sin(p.heading)];
    const at = (d: number, h: number): [number, number, number] => [p.x + cx * d * k, h * (tall ? 1.35 : 1), p.z + cz * d * k];
    const look: [number, number, number] = [p.x - cx * 0.8, tall ? 2.05 : 2.42, p.z - cz * 0.8];
    // on a phone the display has to clear the menu
    shots[`d${i}`] = shot(at(tall ? 15.4 : 12.7, tall ? 5.2 : 4.7), look, 27, 0.18 * sx, up * 0.84, { pace: 0.35, blur: 0.62 });
    shots[`w${i}-hero`] = shot(at(tall ? 15.4 : 12.4, 3.6), look, 27, 0.18 * sx, up * 0.84, { night: 1, pace: 0.5, blur: 0.6 });
    shots[`w${i}-body`] = shot(at(21, 13), [p.x - cx * 3, 0.8, p.z - cz * 3], 27, 0.24 * sx, up, { night: 0.8, pace: 0.5, blur: 0.5 });
  });
  return shots;
}

type Knot = Shot & { key: string; at: number; slope: Pose };
// Smooth channels get the average of the slopes on either side. Height, lens, shift, light and the lid get the harmonic
// mean, which can't overshoot, so the camera never dips under a street and the lid never goes through a roof.
const STRICT = [false, true, false, false, true, false, true, true, true, true, true, true, true, false, true, true, true];
function buildPath(shots: Record<string, Shot>, work: number): Knot[] {
  const knots = getStops().map((s) => {
    const key = s.key.startsWith("w-") ? `w${work}${s.key.slice(1)}` : s.key;
    return { key, at: s.at, slope: new Array<number>(N).fill(0), ...(shots[key] ?? shots.index) };
  });
  const path = knots.filter((k, i) => i === 0 || k.at > knots[i - 1].at + 1);
  for (let i = 1; i < path.length - 1; i++)
    for (let c = 0; c < N; c++) {
      const a = (path[i].pose[c] - path[i - 1].pose[c]) / (path[i].at - path[i - 1].at);
      const b = (path[i + 1].pose[c] - path[i].pose[c]) / (path[i + 1].at - path[i].at);
      path[i].slope[c] = STRICT[c] ? (a * b > 0 ? (2 * a * b) / (a + b) : 0) : (a + b) / 2;
    }
  return path;
}

// Hermite basis: from a to b with slopes ma and mb over a span of 1.
const hermite = (a: number, b: number, ma: number, mb: number, t: number) => {
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * ma + (3 * t2 - 2 * t3) * b + (t3 - t2) * mb;
};

type Read = { i: number; t: number }; // between knots i and i+1, eased for pace
function locate(path: Knot[], s: number): Read {
  let i = 0;
  while (i < path.length - 2 && s >= path[i + 1].at) i++;
  if (path.length < 2) return { i: 0, t: 0 };
  const u = Math.min(1, Math.max(0, (s - path[i].at) / (path[i + 1].at - path[i].at)));
  return { i, t: hermite(0, 1, path[i].pace, path[i + 1].pace, u) };
}
const ring = (key: string) => (/^d\d$/.test(key) ? Number(key[1]) : -1);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function sample(out: Pose, path: Knot[], { i, t }: Read) {
  const a = path[i];
  const b = path[i + 1] ?? a;
  const span = b.at - a.at;
  for (let c = 0; c < N; c++) out[c] = hermite(a.pose[c], b.pose[c], a.slope[c] * span, b.slope[c] * span, t);
  // between two projects the camera lifts to look across the roofs
  if (ring(a.key) >= 0 && ring(b.key) >= 0) {
    const hop = Math.sin(t * Math.PI) ** 2;
    out[1] += hop * 1.9;
    out[3] *= 1 - hop * 0.24;
    out[5] *= 1 - hop * 0.24;
  }
}

// From one pose to another by swinging round the subject, as a crane would, instead of cutting through the city.
// `arc` is how far it backs away and climbs on the way.
const orbit = (p: Pose) => {
  const [x, y, z] = [p[0] - p[3], p[1] - p[4], p[2] - p[5]];
  const r = Math.hypot(x, y, z);
  return { r, turn: Math.atan2(z, x), tilt: Math.asin(y / r) };
};
function swing(out: Pose, a: Pose, b: Pose, t: number, arc = 0) {
  const [p, q] = [orbit(a), orbit(b)];
  const bow = Math.sin(t * Math.PI) * arc;
  const r = p.r + (q.r - p.r) * t + bow;
  const turn = p.turn + wrap(q.turn - p.turn) * t;
  const tilt = Math.min(1.5, p.tilt + (q.tilt - p.tilt) * t + bow * 0.03);
  for (let c = 3; c < N; c++) out[c] = a[c] + (b[c] - a[c]) * t;
  out[0] = out[3] + Math.cos(turn) * Math.cos(tilt) * r;
  out[1] = out[4] + Math.sin(tilt) * r;
  out[2] = out[5] + Math.sin(turn) * Math.cos(tilt) * r;
}

const zero = (): Pose => new Array(N).fill(0);
const goal = zero(); // where the page wants the camera
const from = zero(); // where a jump set out from
const own = zero(); // the visitor's camera, while exploring
const now = zero(); // the pose on screen
const lean = new THREE.Vector2();
const aim = new THREE.Vector3();
const roam = { ...free };
const mark = new THREE.Vector3();

type Drive = { path: Knot[]; s: number; v: number; jump: number; arc: number; nearest: string; loose: number };
const PEEK = 0.17; // how far the lid lifts under the pointer
let ajar = 0;

// `work` is the open case study, or -1.
export default function CameraRig({ plan, work }: { plan: Plan; work: number }) {
  const pathname = usePathname();
  const camera = useThree((s) => s.camera);
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const drive = useRef<Drive>({ path: [], s: -1, v: 0, jump: 1, arc: 0, nearest: "", loose: 0 });

  useEffect(() => {
    const d = drive.current;
    const measure = () => {
      measureStops();
      d.path = buildPath(buildShots(plan, !isWide(), innerWidth / innerHeight), work);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(document.body);
    addEventListener("resize", measure);
    return () => {
      watch.disconnect();
      removeEventListener("resize", measure);
    };
  }, [plan, work, pathname]);

  // Exploring starts from wherever the camera is.
  useEffect(() => {
    let off: (() => void) | undefined;
    const change = () => {
      off?.();
      off = undefined;
      if (!rigState.explore) return;
      const { r, turn, tilt } = orbit(now);
      setFree({ turn, tilt, distance: r, x: now[3], z: now[5] });
      Object.assign(roam, free);
      off = listen(document.getElementById("scene")!, (x, y) => ground(camera, x, y));
    };
    const stop = onExplore(change);
    return () => {
      stop();
      off?.();
    };
  }, [camera]);

  useFrame((state, delta) => {
    const d = drive.current;
    const { path } = d;
    if (!path.length) return;
    const dt = Math.min(delta, 0.05);
    const time = state.clock.elapsedTime;
    if (!reduced) uTime.value = (uTime.value + dt) % 3000;

    // Where the page is, and a critically damped spring that takes the camera there.
    const y = window.scrollY;
    const first = d.s < 0;
    const target = locate(path, y);
    const nearest = path[Math.min(path.length - 1, target.i + (target.t > 0.5 ? 1 : 0))].key;
    const far = Math.abs(y - d.s) > innerHeight * 3.2 || !path.some((k) => k.key === d.nearest);
    if (first) d.s = y;
    else if (reduced) {
      if (nearest !== d.nearest) document.getElementById("scene-fade")?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350 });
    } else if (far) {
      // a link to somewhere else on the page, or another page: fly straight there instead of along the whole curve
      for (let c = 0; c < N; c++) from[c] = now[c];
      d.jump = 0;
      d.arc = -1;
      d.s = y;
      d.v = 0;
    } else {
      const w = 9;
      const x = d.s - y;
      const e = Math.exp(-w * dt);
      const q = (d.v + w * x) * dt;
      d.v = (d.v - w * q) * e;
      d.s = y + (x + q) * e;
    }
    d.nearest = nearest;

    const here = reduced ? { i: path.findIndex((k) => k.key === nearest), t: 0 } : locate(path, d.s);
    sample(goal, path, here);
    if (d.arc < 0) d.arc = Math.min(12, Math.hypot(goal[0] - from[0], goal[2] - from[2]) * 0.35);
    if (d.jump < 1) {
      d.jump = Math.min(1, d.jump + dt / 1.7);
      swing(now, from, goal, ease(ease(d.jump)), d.arc);
    } else for (let c = 0; c < N; c++) now[c] = goal[c];

    // the visitor's own camera takes over, and hands back
    d.loose = THREE.MathUtils.clamp(d.loose + (rigState.explore ? dt : -dt) / (reduced ? 0.01 : 1.1), 0, 1);
    if (d.loose > 0) {
      const k = 1 - Math.exp(-dt * 7);
      for (const key of ["turn", "tilt", "distance", "x", "z", "night"] as const) roam[key] += (free[key] - roam[key]) * k;
      const flat = Math.cos(roam.tilt) * roam.distance;
      own.splice(0, N, roam.x + Math.cos(roam.turn) * flat, 0.5 + Math.sin(roam.tilt) * roam.distance, roam.z + Math.sin(roam.turn) * flat, roam.x, 0.5, roam.z, 34, 0, 0, roam.night, 1, 1, OFF, 0, 0, 0, 0.3);
      swing(now, now, own, ease(d.loose));
    }

    view(state.camera as THREE.PerspectiveCamera, state.size, state.pointer, dt, time, reduced || d.loose > 0);
    report(path, here, work, reduced, d.loose, dt);
    label(plan, state.camera, state.size);
    const s = rigState.stats;
    s.last = delta * 1000;
    s.frame += (s.last - s.frame) * 0.05;
  });
  return null;
}

function view(camera: THREE.PerspectiveCamera, size: { width: number; height: number }, pointer: THREE.Vector2, dt: number, time: number, still: boolean) {
  const [x, y, z, tx, ty, tz, fov, sx, sy, night, rise, detail, high, roll, blur, apart, house] = now;
  ajar += (Number(rigState.peek && rigState.key === "hero" && !still) - ajar) * (1 - Math.exp(-dt * 6));
  const lid = high + ajar * PEEK * (1 - THREE.MathUtils.smoothstep(high, 0, 0.4));
  // the view leans a little after the pointer, and breathes when nothing moves
  lean.lerp(still ? mark.set(0, 0, 0) : mark.set(pointer.x, pointer.y, 0), 1 - Math.exp(-dt * 2.2));
  const turn = lean.x * 0.035 + (still ? 0 : Math.sin(time * 0.16) * 0.008);
  const [dx, dz] = [x - tx, z - tz];
  camera.position.set(tx + dx * Math.cos(turn) - dz * Math.sin(turn), y + lean.y * Math.hypot(dx, dz) * 0.012, tz + dx * Math.sin(turn) + dz * Math.cos(turn));
  camera.fov = fov;
  camera.near = 0.05;
  camera.far = 400;
  camera.setViewOffset(size.width, size.height, -size.width * sx, size.height * sy, size.width, size.height); // also updates the projection
  camera.lookAt(aim.set(tx, ty, tz));
  camera.rotateZ(roll);
  camera.updateMatrixWorld();
  uNight.value = night;
  uDetail.value = detail;
  uHouse.value = house;
  // the city only stands as tall as the lid leaves room for
  uRise.value = THREE.MathUtils.clamp(Math.min(rise, 0.1 + lid * 0.09 + 0.6 * THREE.MathUtils.smoothstep(lid, 3.9, 5)), 0, 1);
  Object.assign(rigState, { lid: Math.max(0, lid), blur, apart });
  rigState.distance = camera.position.distanceTo(aim);
  rigState.camera.x = camera.position.x;
  rigState.camera.z = camera.position.z;
  rigState.camera.angle = Math.atan2(tz - camera.position.z, tx - camera.position.x);
}

// One point on each layer of the exploded view, on the side that faces the copy: lid, city, die and package.
const LAYERS = [[-13.8, 0.95, 1], [-9.5, 0.6, -1.6], [-12, -0.15, 7.4], [-16.6, 0.2, 12]] as const;

// Where lettering goes on screen: each district's name above its square, the tag above whatever is pointed at, and the
// end of each line in the exploded view.
function label(plan: Plan, camera: THREE.Camera, size: { width: number; height: number }) {
  const at = (x: number, y: number, z: number) => {
    mark.set(x, y, z).project(camera);
    return [(mark.x * 0.5 + 0.5) * size.width, (0.5 - mark.y * 0.5) * size.height];
  };
  const { apart, lid } = rigState;
  if (apart > 0.5) LAYERS.forEach(([x, y, z], i) => rigState.layers.set(at(x, y + (i === 0 ? lid : i === 3 ? -DROP * apart : 0), z), i * 2));
  if (rigState.labels > 0.01) plan.plazas.forEach((p, i) => rigState.marks.set(at(p.x, 2.7, p.z), i * 2));
  const o = plan.plazas[rigState.object];
  const b = o ? undefined : plan.buildings.find((x) => x.file === rigState.file);
  if (o) [rigState.tag.x, rigState.tag.y] = at(o.x, 3.3, o.z);
  else if (b) [rigState.tag.x, rigState.tag.y] = at(b.x + b.w / 2, b.h + 0.12, b.z + b.d / 2);
}

// The point on the ground beneath a point on the screen.
const caster = new THREE.Raycaster();
const street = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const spot = new THREE.Vector2();
function ground(camera: THREE.Camera, x: number, y: number) {
  caster.setFromCamera(spot.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera);
  return caster.ray.intersectPlane(street, new THREE.Vector3());
}

// Tell the rest of the scene and the page where we are.
function report(path: Knot[], { i, t }: Read, work: number, reduced: boolean, loose: number, dt: number) {
  const a = path[i].key;
  const b = path[i + 1]?.key ?? a;
  const ra = ring(a);
  const rb = ring(b);
  rigState.key = work >= 0 ? `d${work}` : t > 0.5 ? b : a;
  rigState.approach.fill(0);
  if (ra >= 0) rigState.approach[ra] = 1 - t;
  if (rb >= 0) rigState.approach[rb] = Math.max(rigState.approach[rb], t);
  if (work >= 0) rigState.approach[work] = 1;
  const wide = (k: string) => Number(k === "index");
  const named = reduced ? wide(rigState.key) : THREE.MathUtils.smoothstep(wide(a) * (1 - t) + wide(b) * t, 0.55, 0.9);
  rigState.labels = named * (1 - loose) + loose * THREE.MathUtils.smoothstep(rigState.distance, 14, 22);
  for (let k = 0; k < 8; k++) rigState.display[k] = THREE.MathUtils.smoothstep(rigState.approach[k], 0.46, 0.8) * (1 - loose);
  // On the map, pointing at a project in the list, at its object or at any of its buildings picks out its district.
  const { hover, object, file } = rigState;
  rigState.lit = rigState.labels < 0.5 || rigState.explore ? -1 : hover >= 0 ? hover : object >= 0 ? object : file >= 0 ? FILES[file].district : -1;
  const quick = 1 - Math.exp(-dt * 9);
  uLit.value.forEach((v, k, all) => (all[k] = v + (Number(k === rigState.lit) - v) * quick));
  uRest.value += (Number(rigState.lit >= 0) - uRest.value) * quick;
  uAtlas.value = named * (1 - loose);
  // one language at a time lights its buildings; the last one fades out before the next comes up
  const shown = uKind.value;
  if (shown.x === rigState.kind) shown.y += (Number(shown.x >= 0) - shown.y) * 0.1;
  else if ((shown.y *= 0.86) < 0.05) shown.x = rigState.kind;
}
