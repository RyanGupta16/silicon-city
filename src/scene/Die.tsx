"use client";

import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Floorplan } from "./floorplan";
import type { Palette } from "./palettes";
import { rigState } from "./stations";

const FOG_DENSITY = 0.022;
// Shared, per-frame uniforms (module scope so the React Compiler lets us mutate them).
const uTime = { value: 0 };
const uFocus = { value: [0, 0, 0, 0, 0, 0, 0] };
const uDim = { value: 0 };

const common = /* glsl */ `
  uniform vec3 uFog; uniform float uFogDensity; uniform float uTime;
  uniform vec3 uCopper; uniform vec3 uSignal; uniform vec3 uBody; uniform vec3 uGround;
  uniform vec4 uDist[7]; uniform float uFocus[7]; uniform float uDim;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  // Each district's signature motif, tied to what its project does. Returns emission strength.
  // top = 1 on rooftops, 0 on walls and the ground.
  float signature(int id, vec3 w, float top) {
    vec4 r = uDist[id];
    vec2 q = w.xz - r.xy;
    float size = max(r.z, r.w);
    float t = uTime;
    if (id == 0) { // RecoverOps: a decision sweep crossing the ranked blocks
      float pos = fract(t * 0.22) * 1.6 - 0.3;
      return exp(-pow((q.x / r.z + 0.5 - pos) * 9.0, 2.0)) * (0.3 + top * 1.4);
    }
    if (id == 1) { // VigileAI: sealed perimeter with an audit packet circling it
      vec2 e = r.zw * 0.5 - abs(q);
      float wall = exp(-abs(min(e.x, e.y) + 0.12) * 26.0);
      float packet = pow(fract(atan(q.y, q.x) / 6.2832 + 0.5 - t * 0.12), 30.0);
      return wall * (1.4 + 4.0 * packet) * (1.0 - top * 0.5);
    }
    if (id == 2) { // ECHO: neurons firing across the core
      vec2 cell = floor(w.xz * 4.0);
      return step(0.86, hash(cell + floor(t * 5.0 + hash(cell) * 3.0))) * top * 1.6;
    }
    if (id == 3) { // MARK XLVII: sound waves rippling out from the hub
      float d = length(q);
      return smoothstep(0.9, 1.0, fract(d * 0.7 - t * 0.6)) * (1.0 - smoothstep(size * 0.3, size * 0.65, d)) * 1.4;
    }
    if (id == 4) { // NEXUS: video frames streaming up the towers
      return smoothstep(0.85, 1.0, fract(w.y * 1.3 - t * 1.2)) * (1.0 - top) * 1.6;
    }
    if (id == 5) { // Hughes: radar sweep over the modem
      float a = atan(q.y, q.x) / 6.2832 + 0.5;
      return pow(fract(a - t * 0.25), 22.0) * (1.0 - smoothstep(size * 0.45, size * 0.62, length(q))) * (0.25 + top * 1.6);
    }
    // PlacementIQ: boot sequence, rows lighting up in reading order
    vec2 uv = q / r.zw + 0.5;
    return step(floor(uv.y * 8.0) + uv.x, fract(t * 0.1) * 9.0) * top * 0.8;
  }
`;

const fogChunk = /* glsl */ `
  float fogF = 1.0 - exp(-pow(length(vWorld - cameraPosition) * uFogDensity, 2.0));
  col = mix(col, uFog, fogF);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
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
  uniform vec3 uAccent[7];
  ${common}
  varying vec3 vLocal; varying vec3 vNormal; varying vec3 vWorld; varying vec3 vSize; varying vec4 vData;
  void main() {
    int kind = int(vData.x + 0.5);
    int district = int(vData.y + 0.5);
    vec3 accent = kind == 3 ? uCopper * 1.2 : uAccent[district];
    vec3 col = uBody;
    vec3 p = vLocal * vSize; // y: 0..h, xz: centred
    float top = step(0.5, vNormal.y);

    if (vNormal.y > 0.5) {
      // top face: routing grid, lit cells, rare hot cells, glowing rim
      vec2 e = 0.5 * vSize.xz - abs(p.xz);
      float rim = 1.0 - smoothstep(0.0, 0.04, min(e.x, e.y));
      float k = kind == 1 ? 10.0 : 4.0;
      vec2 g = abs(fract(vWorld.xz * k) - 0.5);
      float grid = smoothstep(0.44, 0.5, max(g.x, g.y));
      col += (kind == 1 ? accent * 0.2 : uCopper * 0.1) * grid;
      vec2 cell = floor(vWorld.xz * k);
      float h = hash(cell + vData.z * 17.0);
      float blink = 0.6 + 0.4 * sin(uTime * 1.5 + hash(cell) * 6.28);
      col += accent * step(0.94, h) * blink * (1.0 - grid) * 0.8;
      col += uSignal * step(0.992, h) * (1.0 - grid) * 2.4;
      if (kind == 3) col = uCopper * 0.18 + accent * rim * 1.4;
      else col += accent * rim * 2.6;
    } else if (vNormal.y > -0.5) {
      // sides: metal-layer bands, windows on towers, bright top edge
      float shade = 0.55 + 0.45 * abs(dot(vNormal, normalize(vec3(0.6, 0.0, 0.8))));
      col *= shade;
      float band = smoothstep(0.44, 0.5, abs(fract(p.y * 6.0) - 0.5));
      col += uCopper * band * 0.12;
      if (kind == 0) {
        float u = abs(vNormal.x) > 0.5 ? vWorld.z : vWorld.x;
        vec2 wc = vec2(u * 7.0, p.y * 6.0);
        vec2 wf = abs(fract(wc) - 0.5);
        float wh = hash(floor(wc) + vData.z * 31.0);
        float pane = step(max(wf.x, wf.y * 1.4), 0.3);
        col += accent * step(0.76, wh) * pane * 0.6;
        col += uSignal * step(0.993, wh) * pane * 2.2;
      }
      float topEdge = 1.0 - smoothstep(0.0, 0.03, vSize.y - p.y);
      col += accent * topEdge * 2.2;
      col *= mix(0.3, 1.0, clamp(p.y / 0.6, 0.0, 1.0)); // fake ground AO
    }

    // Spotlight: the focused district outshines, the rest of the die dims.
    if (kind == 3) {
      col *= mix(1.0, 0.5, uDim);
    } else {
      float f = uFocus[district];
      col *= mix(1.0, mix(0.25, 1.7, f), uDim);
      col += uSignal * signature(district, vWorld, top) * f;
    }
    ${fogChunk}
  }
`;

// ---------- traces (streets), with comet-shaped data pulses ----------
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
  ${common}
  varying vec3 vWorld; varying vec3 vTrace; varying float vAlong;
  void main() {
    bool bus = vTrace.x < 0.5;
    vec3 col = uCopper * (bus ? 0.8 : 0.3);
    // only some local traces carry traffic; direction varies per trace
    float busy = bus ? 1.0 : step(0.45, hash(vec2(vTrace.z, 3.1)));
    float dir = hash(vec2(vTrace.z, 7.7)) > 0.5 ? 1.0 : -1.0;
    float speed = bus ? 3.2 : 1.6;
    float spacing = bus ? 7.0 : 4.0;
    float d = fract((dir * vAlong - uTime * speed) / spacing + vTrace.z);
    float comet = pow(d, bus ? 10.0 : 14.0) * smoothstep(1.0, 0.985, d);
    col += uSignal * comet * busy * (bus ? 4.0 : 2.2);
    col *= mix(1.0, 0.55, uDim);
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
  uniform float uHalf;
  ${common}
  varying vec3 vWorld;
  void main() {
    vec2 p = vWorld.xz;
    float edge = max(abs(p.x), abs(p.y)) - uHalf; // <0 inside the die
    float inside = step(edge, 0.0);
    vec3 col = mix(uFog * 1.4, uGround, inside);
    vec2 g = abs(fract(p * 2.0) - 0.5);
    col += uCopper * smoothstep(0.47, 0.5, max(g.x, g.y)) * 0.03 * inside;
    col += uCopper * exp(-max(edge, 0.0) * 0.9) * 0.08 * (1.0 - inside); // light spill off the die
    col *= mix(1.0, 0.6, uDim);
    for (int i = 0; i < 7; i++) {
      vec2 q = abs(p - uDist[i].xy) - uDist[i].zw * 0.5; // >0 outside the district rect
      float d = max(q.x, q.y);
      if (d > 0.4) continue;
      // District boundary etched into the floor, with brighter corner brackets (chip floorplan style).
      float line = 1.0 - smoothstep(0.012, 0.03, abs(d - 0.11));
      float bracket = line * step(-0.9, min(q.x, q.y));
      float f = uFocus[i];
      vec3 ink = mix(uCopper, uSignal, f);
      col += ink * (line * mix(0.35, 0.9, f) + bracket * mix(1.4, 3.0, f));
      if (f > 0.01) col += uSignal * signature(i, vWorld, 0.0) * f * 0.7;
    }
    ${fogChunk}
  }
`;

const box = () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const lin = (hex: string) => new THREE.Color(hex);

type Props = { plan: Floorplan; palette: Palette; onEnter?: (district: number) => void };

export default function Die({ plan, palette, onEnter }: Props) {
  const blocksRef = useRef<THREE.InstancedMesh>(null);
  const tracesRef = useRef<THREE.InstancedMesh>(null);
  const blockCount = plan.blocks.length + plan.pads.length;

  const materials = useMemo(() => {
    const shared = {
      uFog: { value: lin(palette.wafer) },
      uFogDensity: { value: FOG_DENSITY },
      uTime,
      uFocus,
      uDim,
      uDist: { value: plan.districts.map((r) => new THREE.Vector4(r.x + r.w / 2, r.z + r.d / 2, r.w, r.d)) },
      uCopper: { value: lin(palette.copper) },
      uSignal: { value: lin(palette.signal) },
      uBody: { value: lin(palette.body) },
      uGround: { value: lin(palette.ground) },
    };
    const blocks = new THREE.ShaderMaterial({
      vertexShader: blockVert,
      fragmentShader: blockFrag,
      uniforms: { ...shared, uAccent: { value: palette.accents.map(lin) } },
    });
    const traces = new THREE.ShaderMaterial({ vertexShader: traceVert, fragmentShader: traceFrag, uniforms: shared });
    const ground = new THREE.ShaderMaterial({
      vertexShader: groundVert,
      fragmentShader: groundFrag,
      uniforms: { ...shared, uHalf: { value: plan.size / 2 } },
    });
    return { blocks, traces, ground };
  }, [palette, plan]);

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
    blocks.computeBoundingSphere();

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
    // Ease the spotlight toward the rig's focus weights.
    const k = 1 - Math.exp(-dt * 4);
    let max = 0;
    for (let i = 0; i < 7; i++) {
      uFocus.value[i] += (rigState.focus[i] - uFocus.value[i]) * k;
      max = Math.max(max, uFocus.value[i]);
    }
    uDim.value = max;
  });

  useLayoutEffect(
    () => () => {
      Object.values(materials).forEach((m) => m.dispose());
      Object.values(geometries).forEach((g) => g.dispose());
    },
    [materials, geometries],
  );

  // Buildings are hotspots: clicking a district enters it.
  const districtOf = (e: ThreeEvent<PointerEvent | MouseEvent>) =>
    e.instanceId !== undefined && e.instanceId < plan.blocks.length ? plan.blocks[e.instanceId].district : -1;

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} material={materials.ground}>
        <planeGeometry args={[plan.size * 4, plan.size * 4]} />
      </mesh>
      <instancedMesh ref={tracesRef} args={[geometries.traces, materials.traces, plan.traces.length]} frustumCulled={false} />
      <instancedMesh
        ref={blocksRef}
        args={[geometries.blocks, materials.blocks, blockCount]}
        frustumCulled={false}
        onClick={(e) => {
          const d = districtOf(e);
          if (d >= 0 && onEnter) {
            e.stopPropagation();
            onEnter(d);
          }
        }}
        onPointerMove={(e) => {
          document.body.style.cursor = onEnter && districtOf(e) >= 0 ? "pointer" : "";
        }}
        onPointerOut={() => (document.body.style.cursor = "")}
      />
    </group>
  );
}
