"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { projects } from "@/content/projects";
import type { Floorplan } from "./floorplan";
import type { Palette } from "./palettes";
import { prefersReducedMotion, rigState } from "./stations";

// ECHO's "Latent Space" moment: when the Neural Core is in the spotlight, a hidden-state cloud blooms around its
// spire. Four clusters, one per model (RNN, BiRNN, LSTM, GRU), slowly orbit; a forward pass sweeps outward as a
// bright shell; a few sampled tokens streak between clusters, the way the decoder walks the latent space.
const ECHO = projects.findIndex((p) => p.slug === "echo");
const COUNT = 2600;
const TOKENS = 90;

const vert = /* glsl */ `
  attribute vec4 aSeed; // xyz: unit jitter, w: random 0..1
  attribute float aCluster; // 0..3 model clusters, 4 = travelling token
  uniform float uTime; uniform float uAlpha; uniform float uScale; uniform vec3 uCentres[4];
  varying float vGlow; varying float vCluster;
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  void main() {
    float t = uTime;
    vec3 p;
    if (aCluster < 3.5) {
      vec3 c = uCentres[int(aCluster)];
      // each cluster breathes and swirls around its own centre
      vec3 j = aSeed.xyz * (0.55 + 0.25 * sin(t * 0.6 + aSeed.w * 6.28));
      j.xz = rot(t * (0.25 + aSeed.w * 0.2)) * j.xz;
      p = c + j;
    } else {
      // tokens: travel cluster → cluster along a lifted arc
      float ph = fract(t * (0.12 + aSeed.w * 0.08) + aSeed.x * 7.0);
      int a = int(mod(floor(aSeed.y * 40.0 + t * 0.1), 4.0));
      int b = int(mod(float(a) + 1.0 + floor(aSeed.z * 3.0), 4.0));
      p = mix(uCentres[a], uCentres[b], ph);
      p.y += sin(ph * 3.14159) * 0.7;
    }
    p.xz = rot(t * 0.07) * p.xz; // the whole space turns slowly
    // forward pass: a shell sweeping outward from the core
    float r = length(p);
    float shell = exp(-pow((r - fract(t * 0.22) * 3.2) * 4.0, 2.0));
    vGlow = 0.35 + shell * 1.6 + step(3.5, aCluster) * 1.4;
    vCluster = aCluster;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float size = aCluster > 3.5 ? 2.4 : 1.0 + aSeed.w;
    gl_PointSize = size * uScale * uAlpha / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const frag = /* glsl */ `
  uniform vec3 uColors[5]; uniform float uAlpha;
  varying float vGlow; varying float vCluster;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    vec3 col = uColors[int(vCluster + 0.5)] * vGlow * a * uAlpha;
    gl_FragColor = vec4(clamp(col, 0.0, 8.0), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const uTime = { value: 0 };
const uAlpha = { value: 0 };
const uScale = { value: 60 };
const STILL = prefersReducedMotion();

export default function LatentSpace({ plan, palette }: { plan: Floorplan; palette: Palette }) {
  const lm = plan.landmarks.find((l) => l.district === ECHO);
  const ref = useRef<THREE.Points>(null);

  const { geometry, material, centre } = useMemo(() => {
    const seeds = new Float32Array((COUNT + TOKENS) * 4);
    const cluster = new Float32Array(COUNT + TOKENS);
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-6)) * Math.cos(6.2832 * rnd());
    for (let i = 0; i < COUNT + TOKENS; i++) {
      const token = i >= COUNT;
      seeds.set(token ? [rnd(), rnd(), rnd(), rnd()] : [gauss() * 0.5, gauss() * 0.35, gauss() * 0.5, rnd()], i * 4);
      cluster[i] = token ? 4 : i % 4;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array((COUNT + TOKENS) * 3), 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
    geometry.setAttribute("aCluster", new THREE.BufferAttribute(cluster, 1));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);

    const neon = new THREE.Color(palette.neon[ECHO]);
    const signal = new THREE.Color(palette.signal);
    const material = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: {
        uTime,
        uAlpha,
        uScale,
        // the four model clusters, around the spire (local space; the group sits on the landmark)
        uCentres: {
          value: [
            new THREE.Vector3(1.6, 0.1, 0.3),
            new THREE.Vector3(-0.5, 0.7, 1.5),
            new THREE.Vector3(-1.5, -0.2, -0.5),
            new THREE.Vector3(0.4, 0.9, -1.5),
          ],
        },
        uColors: {
          value: [neon, signal, neon.clone().lerp(new THREE.Color("#ff4fa3"), 0.5), signal.clone().lerp(neon, 0.5), new THREE.Color("#ffffff")],
        },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const centre = lm ? new THREE.Vector3(lm.x, lm.top * 0.45, lm.z) : new THREE.Vector3();
    return { geometry, material, centre };
  }, [palette, lm]);

  useLayoutEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame(({ size, viewport }, dt) => {
    if (!STILL) uTime.value = (uTime.value + dt) % 600;
    uScale.value = 34 * viewport.dpr * (size.height / 900);
    const goal = rigState.focus[ECHO] ?? 0;
    uAlpha.value += (goal - uAlpha.value) * (1 - Math.exp(-dt * 2.5));
    if (ref.current) ref.current.visible = uAlpha.value > 0.01;
  });

  if (!lm) return null;
  return <points ref={ref} geometry={geometry} material={material} position={centre} frustumCulled={false} renderOrder={5} />;
}
