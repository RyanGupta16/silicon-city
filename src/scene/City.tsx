"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { buildCity, buildGround, buildTower, CLOCK } from "./architecture";
import { cityDepth, cityMap, cityMaterial, uCity } from "./cityMaterial";
import { goTo, onExplore } from "./explore";
import { lit, uRise } from "./materials";
import Miniature from "./Miniature";
import { DIE_SIZE, FILES, TOWER, type Plan } from "./plan";
import { clicked, type Enter, hovering, point } from "./pointing";
import { rigState } from "./stations";

// The city itself: every building in one mesh, the ground in another, and a clock tower that keeps the time in Gurugram.

// Which building a ray meets first. Lots are upright boxes, so this is a slab test, not a search through triangles.
function pickFile(plan: Plan, ray: THREE.Ray) {
  const { origin: o, direction: d } = ray;
  let best = Infinity;
  let file = -1;
  for (const b of plan.buildings) {
    const h = Math.max(b.h, 0.06);
    let [near, far] = [0, best];
    for (const [p, v, lo, hi] of [[o.x, d.x, b.x, b.x + b.w], [o.y, d.y, 0, h], [o.z, d.z, b.z, b.z + b.d]]) {
      const [t1, t2] = [(lo - p) / v, (hi - p) / v];
      near = Math.max(near, Math.min(t1, t2));
      far = Math.min(far, Math.max(t1, t2));
    }
    if (near < far) [best, file] = [near, b.file];
  }
  return { file, distance: best };
}

function face() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  return c;
}
const clockTime = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "numeric", hourCycle: "h23" });
function drawClock(c: HTMLCanvasElement) {
  const g = c.getContext("2d")!;
  const [h, m] = clockTime.format(new Date()).split(":").map(Number);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#1c1a17";
  g.fillRect(0, 0, 256, 256);
  g.translate(128, 128);
  g.fillStyle = "#ffe9c4";
  g.beginPath();
  g.arc(0, 0, 118, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#1c1a17";
  for (let i = 0; i < 60; i++) {
    g.save();
    g.rotate((i / 60) * Math.PI * 2);
    if (i % 5 === 0) g.fillRect(-4, -110, 8, 24);
    else g.fillRect(-1.5, -110, 3, 9);
    g.restore();
  }
  for (const [turn, w, len] of [[((h % 12) + m / 60) / 12, 12, 62], [m / 60, 7, 94]]) {
    g.save();
    g.rotate(turn * Math.PI * 2);
    g.fillRect(-w / 2, -len, w, len + 14);
    g.restore();
  }
  g.beginPath();
  g.arc(0, 0, 11, 0, Math.PI * 2);
  g.fill();
}

// The bare silicon round the city, as a die has it from the inside out: power rails, two staggered rows of gold pads with
// a track to each, and the seal ring along the cut edge.
const BORDER = /* glsl */ `#include <color_fragment>
  float gilt = 0.0;
  {
    vec2 q = abs(vAt.xz);
    float e = max(q.x, q.y);
    float u = q.x > q.y ? vAt.z : vAt.x;
    vec2 w = vec2(fwidth(u), max(fwidth(e), 1e-4));
    #define STRIPE(at, half) (1.0 - smoothstep(half - w.y * 0.5, half + w.y * 0.5, abs(e - at))) * min(1.0, 2.0 * half / w.y)
    float n = u / 0.3;
    float row = mod(floor(n), 2.0);
    vec2 pad = abs(vec2((fract(n) - 0.5) * 0.3, e - mix(11.24, 11.5, row)));
    float along = step(min(q.x, q.y), 10.85);
    vec2 inPad = 1.0 - smoothstep(vec2(0.095) - w * 0.5, vec2(0.095) + w * 0.5, pad);
    float track = (1.0 - smoothstep(0.014 - w.x * 0.5, 0.014 + w.x * 0.5, pad.x)) * min(1.0, 0.028 / w.x) * step(11.0, e) * step(e, mix(11.24, 11.5, row));
    float rail = STRIPE(10.93, 0.02) + STRIPE(11.0, 0.012) + STRIPE(11.76, 0.02) + STRIPE(11.83, 0.012);
    gilt = clamp(inPad.x * inPad.y * along, 0.0, 1.0);
    float fine = clamp(rail + track * along * (1.0 - gilt), 0.0, 1.0);
    diffuseColor.rgb = mix(diffuseColor.rgb * (e > 11.9 ? 0.55 : 1.0), vec3(0.4, 0.33, 0.23), fine * 0.7);
    // each pad has an open window in the glass over it, and the mark a test probe left
    float inner = smoothstep(0.0, 0.03, 0.082 - max(pad.x, pad.y));
    float mark = smoothstep(0.03, 0.0, abs(length(pad * vec2(1.0, 0.7)) - 0.018));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.7, 0.46, 0.2) * mix(0.55, 1.0, inner) * (1.0 - 0.35 * mark), gilt);
  }`;
function silicon(gl: THREE.WebGLRenderer) {
  const m = lit(gl, new THREE.MeshPhysicalMaterial({ color: "#4a4846", metalness: 0.9, roughness: 0.36, iridescence: 0.12, iridescenceIOR: 1.8, iridescenceThicknessRange: [285, 285] }), 0.55);
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vAt;")
      .replace("#include <color_fragment>", BORDER)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.42, gilt);");
  };
  return m;
}

export default function City({ plan, work, onEnter }: { plan: Plan; work: number; onEnter: Enter }) {
  const gl = useThree((s) => s.gl);
  const kit = useMemo(() => {
    const walls = cityMaterial();
    const shade = cityDepth();
    const map = cityMap(plan);
    const add = (g: THREE.BufferGeometry, casts: boolean) => {
      const m = new THREE.Mesh(g, walls);
      m.customDepthMaterial = shade;
      m.castShadow = casts;
      m.receiveShadow = true;
      m.frustumCulled = false;
      m.raycast = () => {};
      return m;
    };
    const city = add(buildCity(plan), true);
    city.raycast = (caster, hits) => {
      const { file, distance } = pickFile(plan, caster.ray);
      if (file >= 0) hits.push({ distance, point: caster.ray.at(distance, new THREE.Vector3()), object: city, instanceId: file } as THREE.Intersection);
    };
    const ground = add(buildGround(plan), false);
    const tower = add(buildTower(), true);

    const slice = silicon(gl);
    const die = new THREE.Mesh(new THREE.BoxGeometry(DIE_SIZE, 0.3, DIE_SIZE).translate(0, -0.15, 0), slice);
    die.receiveShadow = true;
    die.raycast = () => {};

    const canvas = face();
    drawClock(canvas);
    const dial = new THREE.CanvasTexture(canvas);
    dial.colorSpace = THREE.SRGBColorSpace;
    dial.anisotropy = 8;
    const glow = new THREE.MeshBasicMaterial({ map: dial });
    const disc = new THREE.CircleGeometry(CLOCK.r, 40);
    const faces = [0, 1, 2, 3].map((k) => {
      const m = new THREE.Mesh(disc, glow);
      m.rotation.y = (k * Math.PI) / 2;
      m.position.set(TOWER.x + Math.sin(m.rotation.y) * CLOCK.out, CLOCK.y, TOWER.z + Math.cos(m.rotation.y) * CLOCK.out);
      m.raycast = () => {};
      return m;
    });
    return { map, city, ground, meshes: [city, ground, tower, die, ...faces], faces, canvas, dial, trash: [walls, shade, map, slice, dial, glow] };
  }, [plan, gl]);

  useLayoutEffect(() => {
    uCity.value = kit.map;
    const id = setInterval(() => redraw(kit), 15_000);
    const moved = () => point(); // the city slides away from under a resting pointer
    addEventListener("scroll", moved, { passive: true });
    const off = onExplore(moved);
    return () => {
      off();
      clearInterval(id);
      removeEventListener("scroll", moved);
      kit.meshes.forEach((x) => x.geometry.dispose());
      kit.trash.forEach((x) => x.dispose());
    };
  }, [kit]);
  useFrame(() => settle(kit.faces));

  // Pointing at a building says which file it is. A click opens its project, or moves the camera closer while exploring.
  const tag = (file: number) => point({ file, hand: rigState.explore || FILES[file].district !== work });
  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (hovering(e)) tag(e.instanceId!);
  };
  return (
    <>
      {kit.meshes.map((m) =>
        m === kit.city ? (
          <primitive
            key={m.uuid}
            object={m}
            onPointerMove={over}
            onPointerOut={() => point()}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              const b = plan.buildings.find((x) => x.file === e.instanceId);
              if (!b || !clicked(e)) return;
              e.stopPropagation();
              if (!rigState.explore) return void (b.district !== work && onEnter(b.district));
              tag(b.file);
              goTo(b.x + b.w / 2, b.z + b.d / 2);
            }}
          />
        ) : (
          <primitive key={m.uuid} object={m} />
        ),
      )}
      <Miniature plan={plan} ground={kit.ground.geometry} />
    </>
  );
}

function settle(faces: THREE.Mesh[]) {
  for (const f of faces) f.visible = uRise.value > 0.585; // when the tower is up
}
function redraw({ canvas, dial }: { canvas: HTMLCanvasElement; dial: THREE.CanvasTexture }) {
  drawClock(canvas);
  dial.needsUpdate = true;
}
