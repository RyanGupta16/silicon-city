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

// Camera stop for each station key; districts get a low, close view from a varied angle.
function buildPoses(plan: Floorplan): Record<string, Pose> {
  const poses: Record<string, Pose> = {
    package: pose([0, 30, 31], [0, 1.5, 0]),
    floorplan: pose([19, 17, 23], [0, 0, 0]),
    about: pose([-22, 26, 18], [0, 0, 0]),
    contact: pose([0, 38, 0.01], [0, 0, 0]),
  };
  plan.districts.forEach((r, i) => {
    const cx = r.x + r.w / 2;
    const cz = r.z + r.d / 2;
    const size = Math.max(r.w, r.d);
    const angle = 0.6 + i * 0.9;
    const dist = size * 0.75 + 4;
    const height = Math.max(5, size * 0.5 + 3); // stay above the tallest towers
    poses[`d${i}`] = pose([cx + Math.cos(angle) * dist, height, cz + Math.sin(angle) * dist], [cx, 0.6, cz]);
  });
  return poses;
}

// Portrait screens are narrow: pull the wide shots back so the whole chip fits.
function portraitPoses(poses: Record<string, Pose>): Record<string, Pose> {
  const out: Record<string, Pose> = { ...poses };
  for (const key of ["package", "floorplan", "about", "contact"]) {
    const p = poses[key];
    out[key] = { pos: p.target.clone().lerp(p.pos, 1.75), target: p.target.clone() };
  }
  return out;
}

const ease = (t: number) => t * t * (3 - 2 * t);
const goal = pose([0, 0, 0], [0, 0, 0]); // per-frame scratch

// Frame the subject away from the HTML copy: right of it on desktop, above it on portrait screens.
function frame(camera: THREE.PerspectiveCamera, w: number, h: number) {
  if (w >= h) camera.setViewOffset(w, h, -w * 0.16, 0, w, h);
  else camera.setViewOffset(w, h, 0, h * 0.17, w, h);
  camera.fov = w >= h ? 38 : 50;
  camera.updateProjectionMatrix();
}

export default function CameraRig({ plan }: { plan: Floorplan }) {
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
    const a = poses[keys[index]] ?? poses.package;
    const b = poses[keys[index + 1]] ?? a;
    const t = reduced ? 0 : ease(frac);
    goal.pos.lerpVectors(a.pos, b.pos, t);
    goal.target.lerpVectors(a.target, b.target, t);

    // Idle sway so the city never looks frozen.
    if (!reduced) {
      const e = state.clock.elapsedTime;
      goal.pos.x += Math.sin(e * 0.21) * 0.35;
      goal.pos.y += Math.sin(e * 0.17) * 0.2;
    }

    if (!cur.current) cur.current = { pos: goal.pos.clone(), target: goal.target.clone() };
    const key = keys[index] ?? "package";
    if (reduced && key !== last.current.key) {
      cur.current.pos.copy(goal.pos); // hard cut, masked by a short fade from black
      cur.current.target.copy(goal.target);
      document.getElementById("scene-fade")?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350 });
    }
    last.current.key = key;
    const k = 1 - Math.exp(-dt * 3.5);
    cur.current.pos.lerp(goal.pos, k);
    cur.current.target.lerp(goal.target, k);
    camera.position.copy(cur.current.pos);
    camera.lookAt(cur.current.target);

    rigState.key = key;
    rigState.x = cur.current.target.x;
    rigState.z = cur.current.target.z;
    rigState.progress = (index + (reduced ? 0 : frac)) / Math.max(1, keys.length - 1);
    // Lid lifts off during the package → floorplan transition (read by Package).
    rigState.lift = index > 0 ? 1 : reduced ? 0 : ease(frac);
  });

  return null;
}
