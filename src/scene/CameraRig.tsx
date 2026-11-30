"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { Floorplan } from "./floorplan";
import { prefersReducedMotion, readStations, rigState } from "./stations";

type Pose = { pos: THREE.Vector3; target: THREE.Vector3 };
const pose = (p: [number, number, number], t: [number, number, number]): Pose => ({
  pos: new THREE.Vector3(...p),
  target: new THREE.Vector3(...t),
});

// Camera stop for each station key. Home: package, floorplan, d0..d6, about, contact. Résumé: r-hero, r-body.
// Case-study pages (/work/[slug]): w{i}-hero is a rooftop-level view inside district i, w{i}-body pulls back.
function buildPoses(plan: Floorplan): Record<string, Pose> {
  const poses: Record<string, Pose> = {
    package: pose([0, 30, 31], [0, 1.5, 0]),
    floorplan: pose([20, 25, 31], [-7.5, 0, 4]),
    about: pose([-22, 26, 18], [0, 0, 0]),
    contact: pose([0, 38, 0.01], [0, 0, 0]),
    // Résumé (/resume): a low skyline across the whole city, then a high pass over the die while reading.
    "r-hero": pose([-17, 8.5, 21], [2, 1.6, -2]),
    "r-body": pose([6, 34, 20], [0, 0, 0]),
  };
  plan.districts.forEach((r, i) => {
    const cx = r.x + r.w / 2;
    const cz = r.z + r.d / 2;
    const size = Math.max(r.w, r.d);
    const angle = 0.6 + i * 0.9;
    const dist = size * 0.75 + 4;
    const height = Math.max(5, size * 0.5 + 3); // stay above the tallest towers
    poses[`d${i}`] = pose([cx + Math.cos(angle) * dist, height, cz + Math.sin(angle) * dist], [cx, 0.6, cz]);

    const maxH = Math.max(...plan.blocks.filter((b) => b.district === i).map((b) => b.h));
    const a = angle + 0.5;
    const near = size * 0.45 + 2.4;
    poses[`w${i}-hero`] = pose([cx + Math.cos(a) * near, maxH + 1.8, cz + Math.sin(a) * near], [cx, maxH * 0.3, cz]);
    const far = size * 0.9 + 5;
    poses[`w${i}-body`] = pose([cx + Math.cos(a + 1.2) * far, size * 0.6 + 5, cz + Math.sin(a + 1.2) * far], [cx, 0, cz]);
  });
  return poses;
}

// Portrait screens are narrow: pull the wide shots back so the whole chip fits.
function portraitPoses(poses: Record<string, Pose>): Record<string, Pose> {
  const out: Record<string, Pose> = { ...poses };
  for (const key of ["package", "floorplan", "about", "contact", "r-hero", "r-body"]) {
    const p = poses[key];
    out[key] = { pos: p.target.clone().lerp(p.pos, 1.75), target: p.target.clone() };
  }
  return out;
}

const ease = (t: number) => t * t * (3 - 2 * t);
const goal = pose([0, 0, 0], [0, 0, 0]); // per-frame scratch
const district = (key: string | undefined) => (key && /^d\d$/.test(key) ? Number(key[1]) : -1);

// Frame the subject away from the HTML copy: right of it on desktop, above it on portrait screens.
function frame(camera: THREE.PerspectiveCamera, w: number, h: number) {
  if (w >= h) camera.setViewOffset(w, h, -w * 0.16, 0, w, h);
  else camera.setViewOffset(w, h, 0, h * 0.17, w, h);
  camera.fov = w >= h ? 38 : 50;
  camera.updateProjectionMatrix();
}

// `work` is the district index of the open case study, or -1 on other routes.
export default function CameraRig({ plan, work }: { plan: Floorplan; work: number }) {
  const sets = useMemo(() => {
    const landscape = buildPoses(plan);
    return { landscape, portrait: portraitPoses(landscape) };
  }, [plan]);
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const cur = useRef<Pose | null>(null);
  const last = useRef({ key: "", w: 0, h: 0 });

  useFrame((state, dt) => {
    const camera = state.camera as THREE.PerspectiveCamera;
    const { width: w, height: h } = state.size;
    if (w !== last.current.w || h !== last.current.h) {
      frame(camera, w, h);
      last.current.w = w;
      last.current.h = h;
    }

    const poses = w >= h ? sets.landscape : sets.portrait;
    const { keys, index, frac } = readStations();
    // Case-study sections are tagged generically ("w-hero"); resolve them to this district.
    const resolve = (k: string | undefined) => (k && k.startsWith("w-") ? `w${work}${k.slice(1)}` : k);
    const keyA = resolve(keys[index]);
    const keyB = resolve(keys[index + 1]);
    const a = (keyA && poses[keyA]) || poses.package;
    const b = (keyB && poses[keyB]) || a;
    const t = reduced ? 0 : ease(frac);
    goal.pos.lerpVectors(a.pos, b.pos, t);
    goal.target.lerpVectors(a.target, b.target, t);

    const e = state.clock.elapsedTime;
    if (!reduced) {
      if (work >= 0) {
        // Slow orbit around the district while reading its case study.
        const ang = Math.sin(e * 0.05) * 0.35;
        const dx = goal.pos.x - goal.target.x;
        const dz = goal.pos.z - goal.target.z;
        goal.pos.x = goal.target.x + dx * Math.cos(ang) - dz * Math.sin(ang);
        goal.pos.z = goal.target.z + dx * Math.sin(ang) + dz * Math.cos(ang);
      }
      // Idle sway so the city never looks frozen.
      goal.pos.x += Math.sin(e * 0.21) * 0.35;
      goal.pos.y += Math.sin(e * 0.17) * 0.2;
    }

    if (!cur.current) cur.current = { pos: goal.pos.clone(), target: goal.target.clone() };
    const key = keyA ?? "package";
    if (reduced && key !== last.current.key) {
      cur.current.pos.copy(goal.pos); // hard cut, masked by a short fade from black
      cur.current.target.copy(goal.target);
      document.getElementById("scene-fade")?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350 });
    }
    last.current.key = key;
    const k = 1 - Math.exp(-dt * 3);
    cur.current.pos.lerp(goal.pos, k);
    cur.current.target.lerp(goal.target, k);
    camera.position.copy(cur.current.pos);
    camera.lookAt(cur.current.target);

    // Spotlight weights: the district being visited outshines the rest.
    rigState.focus.fill(0);
    if (work >= 0) rigState.focus[work] = 1;
    else {
      const da = district(keyA);
      const db = district(keyB);
      if (da >= 0) rigState.focus[da] += 1 - t;
      if (db >= 0) rigState.focus[db] += t;
    }

    rigState.key = work >= 0 ? `d${work}` : key;
    rigState.x = cur.current.target.x;
    rigState.z = cur.current.target.z;
    rigState.progress = (index + (reduced ? 0 : frac)) / Math.max(1, keys.length - 1);
    // Lid lifts off during the package → floorplan transition (read by Package); gone everywhere else.
    rigState.lift = keyA !== "package" ? 1 : reduced ? 0 : ease(frac);
  });

  return null;
}
