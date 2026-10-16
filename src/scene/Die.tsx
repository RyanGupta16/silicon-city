"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { generateFloorplan } from "./floorplan";

// Draft district accents (M4 gives each district its own identity).
const ACCENTS = ["#5fd4e8", "#e8a25f", "#9d7bff", "#4fe0b0", "#ff7a8a", "#7fa8ff", "#f2d27a"];
const FOG = new THREE.Color("#07050b");
const FOG_DENSITY = 0.022;
const uTime = { value: 0 }; // shared clock for all die shaders

const fogChunk = /* glsl */ `
  float fogF = 1.0 - exp(-pow(length(vWorld - cameraPosition) * uFogDensity, 2.0));
  col = mix(col, uFog, fogF);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

const hash = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;

// ---------- blocks (buildings + bond pads) ----------
const blockVert = /* glsl */ `
  attribute vec4 aData; // kind, district, seed, unused
  varying vec3 vLocal; varying vec3 vNormal; varying vec3 vWorld; varying vec3 vSize; varying vec4 vData;
  void main() {
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vLocal = position; vNormal = normal; vWorld = wp.xyz; vData = aData;
    vSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const blockFrag = /* glsl */ `
  uniform vec3 uAccent[7]; uniform vec3 uFog; uniform float uFogDensity; uniform float uTime;
  varying vec3 vLocal; varying vec3 vNormal; varying vec3 vWorld; varying vec3 vSize; varying vec4 vData;
  ${hash}
  void main() {
    int kind = int(vData.x + 0.5);
    vec3 accent = kind == 3 ? vec3(0.95, 0.72, 0.38) : uAccent[int(vData.y + 0.5)];
    vec3 copper = vec3(0.85, 0.5, 0.22);
    vec3 col = vec3(0.024, 0.02, 0.036);
    vec3 p = vLocal * vSize; // y: 0..h, xz: centred

    if (vNormal.y > 0.5) {
      // top face: routing grid, lit cells, glowing rim
      vec2 e = 0.5 * vSize.xz - abs(p.xz);
      float rim = 1.0 - smoothstep(0.0, 0.04, min(e.x, e.y));
      float k = kind == 1 ? 10.0 : 4.0;
      vec2 g = abs(fract(vWorld.xz * k) - 0.5);
      float grid = smoothstep(0.44, 0.5, max(g.x, g.y));
      col += (kind == 1 ? accent * 0.22 : copper * 0.12) * grid;
      vec2 cell = floor(vWorld.xz * k);
      float lit = step(0.94, hash(cell + vData.z * 17.0));
      float blink = 0.6 + 0.4 * sin(uTime * 1.5 + hash(cell) * 6.28);
      col += accent * lit * blink * (1.0 - grid) * 0.9;
      if (kind == 3) col = vec3(0.16, 0.1, 0.04) + accent * rim * 1.4;
      else col += accent * rim * 2.6;
    } else if (vNormal.y > -0.5) {
      // sides: metal-layer bands, windows on towers, bright top edge
      float shade = 0.55 + 0.45 * abs(dot(vNormal, normalize(vec3(0.6, 0.0, 0.8))));
      col *= shade;
      float band = smoothstep(0.44, 0.5, abs(fract(p.y * 6.0) - 0.5));
      col += copper * band * 0.14;
      if (kind == 0) {
        float u = abs(vNormal.x) > 0.5 ? vWorld.z : vWorld.x;
        vec2 wc = vec2(u * 7.0, p.y * 6.0);
        vec2 wf = abs(fract(wc) - 0.5);
        float win = step(0.72, hash(floor(wc) + vData.z * 31.0)) * step(max(wf.x, wf.y * 1.4), 0.3);
        col += accent * win * 0.75;
      }
      float topEdge = 1.0 - smoothstep(0.0, 0.03, vSize.y - p.y);
      col += accent * topEdge * 2.2;
      col *= mix(0.35, 1.0, clamp(p.y / 0.6, 0.0, 1.0)); // fake ground AO
    }
    ${fogChunk}
  }
`;

// ---------- traces (streets), with travelling data pulses ----------
const traceVert = /* glsl */ `
  attribute vec3 aTrace; // level, length, phase
  varying vec3 vWorld; varying vec3 vTrace; varying float vAlong;
  void main() {
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = wp.xyz; vTrace = aTrace; vAlong = (position.x + 0.5) * aTrace.y;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const traceFrag = /* glsl */ `
  uniform vec3 uFog; uniform float uFogDensity; uniform float uTime;
  varying vec3 vWorld; varying vec3 vTrace; varying float vAlong;
  void main() {
    bool bus = vTrace.x < 0.5;
    vec3 copper = vec3(0.85, 0.5, 0.22);
    vec3 col = copper * (bus ? 0.9 : 0.35);
    float speed = bus ? 3.0 : 1.4;
    float spacing = bus ? 6.0 : 3.5;
    float d = fract((vAlong - uTime * speed) / spacing + vTrace.z);
    float pulse = smoothstep(0.9, 1.0, d) * step(d, 0.999);
    col += vec3(0.37, 0.83, 0.91) * pulse * (bus ? 3.0 : 1.6);
    ${fogChunk}
  }
`;

// ---------- substrate ----------
const groundVert = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const groundFrag = /* glsl */ `
  uniform vec3 uFog; uniform float uFogDensity; uniform float uHalf;
  varying vec3 vWorld;
  void main() {
    vec2 p = vWorld.xz;
    float inside = step(max(abs(p.x), abs(p.y)), uHalf);
    vec3 col = mix(vec3(0.012, 0.01, 0.018), vec3(0.03, 0.022, 0.045), inside);
    vec2 g = abs(fract(p * 2.0) - 0.5);
    col += vec3(0.25, 0.18, 0.4) * smoothstep(0.47, 0.5, max(g.x, g.y)) * 0.05 * inside;
    ${fogChunk}
  }
`;

const box = () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);

export default function Die({ seed }: { seed: number }) {
  const plan = useMemo(() => generateFloorplan(seed), [seed]);
  const blocksRef = useRef<THREE.InstancedMesh>(null);
  const tracesRef = useRef<THREE.InstancedMesh>(null);
  const blockCount = plan.blocks.length + plan.pads.length;

  const shared = useMemo(
    () => ({
      uFog: { value: FOG },
      uFogDensity: { value: FOG_DENSITY },
      uTime,
    }),
    [],
  );

  const materials = useMemo(() => {
    const blocks = new THREE.ShaderMaterial({
      vertexShader: blockVert,
      fragmentShader: blockFrag,
      uniforms: { ...shared, uAccent: { value: ACCENTS.map((c) => new THREE.Color(c)) } },
    });
    const traces = new THREE.ShaderMaterial({ vertexShader: traceVert, fragmentShader: traceFrag, uniforms: shared });
    const ground = new THREE.ShaderMaterial({
      vertexShader: groundVert,
      fragmentShader: groundFrag,
      uniforms: { ...shared, uHalf: { value: plan.size / 2 } },
    });
    return { blocks, traces, ground };
  }, [shared, plan.size]);

  const geometries = useMemo(() => {
    const blocks = box();
    const data = new Float32Array(blockCount * 4);
    plan.blocks.forEach((b, i) => data.set([b.kind, b.district, b.seed, 0], i * 4));
    plan.pads.forEach((_, i) => data.set([3, 0, i * 0.37, 0], (plan.blocks.length + i) * 4));
    blocks.setAttribute("aData", new THREE.InstancedBufferAttribute(data, 4));

    const traces = box();
    const tdata = new Float32Array(plan.traces.length * 3);
    plan.traces.forEach((t, i) => {
      const len = Math.hypot(t.x2 - t.x1, t.z2 - t.z1);
      tdata.set([t.level, len, (i * 0.618) % 1], i * 3);
    });
    traces.setAttribute("aTrace", new THREE.InstancedBufferAttribute(tdata, 3));
    return { blocks, traces };
  }, [plan, blockCount]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const pos = new THREE.Vector3();
    const flat = new THREE.Quaternion();
    const turned = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);

    const blocks = blocksRef.current!;
    plan.blocks.forEach((b, i) => {
      m.compose(pos.set(b.x + b.w / 2, 0, b.z + b.d / 2), flat, s.set(b.w, b.h, b.d));
      blocks.setMatrixAt(i, m);
    });
    plan.pads.forEach((p, i) => {
      m.compose(pos.set(p.x, 0, p.z), flat, s.set(p.size, 0.05, p.size));
      blocks.setMatrixAt(plan.blocks.length + i, m);
    });
    blocks.instanceMatrix.needsUpdate = true;

    const traces = tracesRef.current!;
    plan.traces.forEach((t, i) => {
      const vertical = t.x1 === t.x2;
      const len = Math.hypot(t.x2 - t.x1, t.z2 - t.z1);
      q.copy(vertical ? turned : flat);
      m.compose(pos.set((t.x1 + t.x2) / 2, 0.004 + t.level * 0.002, (t.z1 + t.z2) / 2), q, s.set(len, 0.012, t.width));
      traces.setMatrixAt(i, m);
    });
    traces.instanceMatrix.needsUpdate = true;
  }, [plan]);

  useFrame((_, dt) => {
    uTime.value = (uTime.value + dt) % 1000;
  });

  useLayoutEffect(
    () => () => {
      Object.values(materials).forEach((m) => m.dispose());
      Object.values(geometries).forEach((g) => g.dispose());
    },
    [materials, geometries],
  );

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} material={materials.ground}>
        <planeGeometry args={[plan.size * 4, plan.size * 4]} />
      </mesh>
      <instancedMesh ref={tracesRef} args={[geometries.traces, materials.traces, plan.traces.length]} frustumCulled={false} />
      <instancedMesh ref={blocksRef} args={[geometries.blocks, materials.blocks, blockCount]} frustumCulled={false} />
    </group>
  );
}
