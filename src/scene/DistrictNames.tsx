"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { projects } from "@/content/projects";
import type { Floorplan } from "./floorplan";
import type { Palette } from "./palettes";
import { prefersReducedMotion, rigState } from "./stations";

// Game-map district names: a holographic LED sign floating over each district's master tower,
// readable from the aerial views. Fades out at district stops, where the DOM callout takes over.
const TEX_W = 1024;
const TEX_H = 288;
const ASPECT = TEX_W / TEX_H;
const uTime = { value: 0 };
const noRaycast = () => {};
// Reduced motion: shader time stands still (a lit, frozen city).
const STILL = prefersReducedMotion();

function drawSign(canvas: HTMLCanvasElement, i: number) {
  const g = canvas.getContext("2d")!;
  const p = projects[i];
  const mono = getComputedStyle(document.body).getPropertyValue("--font-geist-mono").trim() || "monospace";
  g.clearRect(0, 0, TEX_W, TEX_H);
  g.fillStyle = "rgba(255,255,255,0.07)"; // faint panel behind the text
  g.fillRect(24, 24, TEX_W - 48, TEX_H - 48);
  g.fillStyle = "#fff";
  g.strokeStyle = "#fff";
  g.lineWidth = 6;
  // corner brackets, as on the die
  for (const [x, y, dx, dy] of [
    [24, 24, 1, 1],
    [TEX_W - 24, 24, -1, 1],
    [24, TEX_H - 24, 1, -1],
    [TEX_W - 24, TEX_H - 24, -1, -1],
  ]) {
    g.beginPath();
    g.moveTo(x, y + dy * 46);
    g.lineTo(x, y);
    g.lineTo(x + dx * 46, y);
    g.stroke();
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `500 34px ${mono}`;
  g.letterSpacing = "8px";
  g.fillText(`${String(i + 1).padStart(2, "0")} · ${p.district.part} · ${p.district.name.toUpperCase()}`, TEX_W / 2, 78);
  let size = 128;
  g.letterSpacing = "6px";
  do g.font = `700 ${size--}px ${mono}`;
  while (g.measureText(p.title.toUpperCase()).width > TEX_W - 120);
  g.fillText(p.title.toUpperCase(), TEX_W / 2, 170);
  g.fillRect(TEX_W / 2 - 150, 238, 300, 6); // underline bar
}

const vert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

const frag = /* glsl */ `
  uniform sampler2D uMap; uniform vec3 uColor; uniform float uTime; uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    float a = texture2D(uMap, vUv).a;
    // LED dot matrix, averaged away once the dots get smaller than a pixel
    vec2 g = vUv * vec2(${(TEX_W / 3).toFixed(1)}, ${(TEX_H / 3).toFixed(1)});
    vec2 fw = fwidth(g);
    float dots = mix(step(length(fract(g) - 0.5), 0.45), 0.7, smoothstep(0.3, 0.8, max(fw.x, fw.y)));
    float scan = 0.85 + 0.15 * sin(vUv.y * 240.0 - uTime * 5.0);
    float flicker = 0.9 + 0.1 * step(0.5, fract(sin(floor(uTime * 14.0)) * 43758.5));
    // boot-in: the sign wipes on left to right as it fades in
    float wipe = step(vUv.x, uAlpha * 1.2);
    vec3 col = uColor * a * dots * scan * flicker * 2.4 * wipe;
    gl_FragColor = vec4(col * uAlpha, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

type Props = { plan: Floorplan; palette: Palette; onEnter?: (district: number) => void };

export default function DistrictNames({ plan, palette, onEnter }: Props) {
  const meshes = useRef<(THREE.Mesh | null)[]>([]);

  const signs = useMemo(
    () =>
      plan.landmarks.map((l) => {
        const r = plan.districts[l.district];
        const w = Math.min(4.2, Math.max(2.6, Math.min(r.w, r.d) * 0.7));
        const canvas = document.createElement("canvas");
        canvas.width = TEX_W;
        canvas.height = TEX_H;
        drawSign(canvas, l.district);
        const map = new THREE.CanvasTexture(canvas);
        map.anisotropy = 4;
        const material = new THREE.ShaderMaterial({
          vertexShader: vert,
          fragmentShader: frag,
          uniforms: {
            uMap: { value: map },
            uColor: { value: new THREE.Color(palette.neon[l.district]) },
            uTime,
            uAlpha: { value: 0 },
          },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const h = w / ASPECT;
        return { canvas, map, material, w, h, pos: new THREE.Vector3(l.x, l.top + 0.25 + h / 2, l.z), district: l.district };
      }),
    [plan, palette],
  );

  // Redraw once the web fonts have loaded (the first draw may have used the fallback).
  useEffect(() => {
    let live = true;
    document.fonts.ready.then(() => {
      if (!live) return;
      signs.forEach((s) => {
        drawSign(s.canvas, s.district);
        s.map.needsUpdate = true;
      });
    });
    return () => {
      live = false;
    };
  }, [signs]);

  useLayoutEffect(
    () => () =>
      signs.forEach((s) => {
        s.map.dispose();
        s.material.dispose();
      }),
    [signs],
  );

  useFrame(({ camera }, dt) => {
    if (!STILL) uTime.value = (uTime.value + dt) % 1000;
    const lift = THREE.MathUtils.smoothstep(rigState.lift, 0.6, 0.95);
    const focused = Math.max(...rigState.focus);
    signs.forEach((s, i) => {
      const mesh = meshes.current[i];
      if (!mesh) return;
      mesh.quaternion.copy(camera.quaternion); // billboard
      const near = THREE.MathUtils.smoothstep(camera.position.distanceTo(s.pos), 7, 13);
      const goal = lift * near * (1 - focused); // aerial views only; a visited district has its DOM callout
      const u = s.material.uniforms.uAlpha;
      u.value += (goal - u.value) * (1 - Math.exp(-dt * 5));
      mesh.visible = u.value > 0.01;
      // three.js raycasts invisible meshes too: a faded-out sign must not catch hovers or clicks
      mesh.raycast = u.value > 0.3 ? THREE.Mesh.prototype.raycast : noRaycast;
    });
  });

  return (
    <group>
      {signs.map((s, i) => (
        <mesh
          key={s.district}
          ref={(el) => {
            meshes.current[i] = el;
          }}
          position={s.pos}
          material={s.material}
          renderOrder={4}
          onClick={(e) => {
            if (!onEnter) return;
            e.stopPropagation();
            onEnter(s.district);
          }}
          onPointerMove={() => onEnter && (document.body.style.cursor = "pointer")}
          onPointerOut={() => (document.body.style.cursor = "")}
        >
          <planeGeometry args={[s.w, s.h]} />
        </mesh>
      ))}
    </group>
  );
}
