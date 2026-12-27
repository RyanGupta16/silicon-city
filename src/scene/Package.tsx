"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { engraving, lidGeometry, LID, LID_GLSL, passives, ringGeometry, SEAT, socketGeometry, screwGeometry, substrateGeometry } from "./chip";
import { uCity } from "./cityMaterial";
import { shell } from "./forms";
import { lit, made, spill, uHouse, uRise, uSpill } from "./materials";
import { clicked, hovering, point, SOLID } from "./pointing";
import { rigState } from "./stations";

// The processor the city is inside. Its lid lifts as you scroll: first a hair's breadth, with the light escaping, then
// clear of the skyline. At the end of the page it comes down again.

export const DROP = 3.4; // how far the package sinks below the die when it's pulled apart
const uUnder = { value: 0 };
const CURTAIN = /* glsl */ `
  uniform float uAmount; varying vec2 vAt; varying float vEnd;
  void main() {
    // brightest under the lid, uneven along it, as light from a city would be, and gone before the corners
    float street = 0.85 + 0.2 * sin(vAt.x * 1.7) * sin(vAt.x * 0.61 + 1.0) + 0.06 * sin(vAt.x * 5.3);
    float ends = smoothstep(12.4, 8.0, vEnd);
    gl_FragColor = vec4(vec3(1.0, 0.68, 0.38) * uAmount * mix(0.18, 1.0, pow(vAt.y, 1.6)) * street * ends, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// The lid's metal, shared with the miniature of this processor on the website's own square.
let etched: THREE.Texture | undefined;
export function lidMaterial(gl: THREE.WebGLRenderer, strength = 1) {
  const uEtch = { value: (etched ??= engraving()) };
  return spill(lit(gl, made("nickel"), strength), (shader) => {
    Object.assign(shader.uniforms, { uEtch, uCity, uUnder });
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${LID_GLSL.vertex}`).replace("#include <begin_vertex>", `#include <begin_vertex>\n${LID_GLSL.place}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${LID_GLSL.fragment}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${LID_GLSL.surface}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${LID_GLSL.glow}`);
  }, false);
}

function buildKit(gl: THREE.WebGLRenderer) {
  const board = spill(lit(gl, made("black", { color: "#1d2422", roughness: 0.46, clearcoat: 0.5, clearcoatRoughness: 0.32 }), 0.7), (shader) => {
    // copper just under the lacquer: a fine escape pattern from the die out to the edge
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      /* glsl */ `#include <color_fragment>
      {
        vec2 p = abs(vAt.x) > abs(vAt.z) ? vec2(vAt.z, abs(vAt.x)) : vec2(vAt.x, abs(vAt.z));
        float u = (p.x + clamp(p.y - 14.9, 0.0, 0.5) * sign(p.x)) * 7.0;
        float w = fwidth(u);
        float d = abs(fract(u) - 0.5) * 2.0;
        float run = mix(smoothstep(0.55 - w, 0.55 + w, d), 0.45, smoothstep(0.3, 0.9, w)) * step(abs(p.x), p.y - 1.6) * step(p.y, 15.7);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.062, 0.054), run * step(0.5, vOut.y));
      }`,
    );
  });
  const ring = spill(lit(gl, made("nickel", { color: "#6d6a66", roughness: 0.48 }), 0.6));
  const socket = spill(lit(gl, made("gunmetal"), 0.9));
  const steel = spill(lit(gl, made("steel", { roughness: 0.28 })));
  const ceramic = spill(lit(gl, made("ceramic", { color: "#8d7458", roughness: 0.7, clearcoat: 0 }), 0.45));
  const tin = spill(lit(gl, made("steel", { color: "#b9b8b6", roughness: 0.55 }), 0.7));

  const uAmount = { value: 0 };
  const curtain = new THREE.ShaderMaterial({
    uniforms: { uAmount, uGrade: { value: new Float32Array(4) } },
    vertexShader: "varying vec2 vAt; varying float vEnd; void main() { vAt = vec2(position.x + position.z, position.y); vEnd = min(abs(position.x), abs(position.z)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: CURTAIN,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  curtain.uniforms.uGrade = THREE.ShaderLib.basic.uniforms.uGrade;
  const small = passives();
  const still: [THREE.BufferGeometry, THREE.Material][] = [
    [substrateGeometry(), board],
    [ringGeometry(), ring],
    [socketGeometry(), socket],
    [screwGeometry(), steel],
    [small.body, ceramic],
    [small.ends, tin],
  ];
  return { still, uAmount, lid: { geometry: lidGeometry(), material: lidMaterial(gl) }, glow: { geometry: shell(LID - 2.6, LID - 2.6, 0.8, [[0, 0], [0, 1]], { seg: 6 }), material: curtain } };
}

// The package hides what's behind it from the pointer as well as from the eye. For the lid a box is as good as its shape.
const box = new THREE.Box3();
const spot = new THREE.Vector3();
function meetLid(this: THREE.Mesh, { ray }: THREE.Raycaster, hits: THREE.Intersection[]) {
  if (!this.visible) return;
  if (!this.geometry.boundingBox) this.geometry.computeBoundingBox();
  if (ray.intersectBox(box.copy(this.geometry.boundingBox!).applyMatrix4(this.matrixWorld), spot)) hits.push({ distance: spot.distanceTo(ray.origin), point: spot.clone(), object: this });
}
const WALLS = 2; // of the parts that stay put, the board and the frame: the rest is too low to hide anything
const shut = () => rigState.key === "hero" && !rigState.explore; // at the start of the page, where a click opens it

export default function Package({ onOpen }: { onOpen: () => void }) {
  const gl = useThree((s) => s.gl);
  const kit = useMemo(() => buildKit(gl), [gl]);
  const lid = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.Mesh>(null);
  const body = useRef<THREE.Group>(null);
  useLayoutEffect(
    () => () => {
      kit.still.flat().forEach((x) => x.dispose());
      [kit.lid.geometry, kit.lid.material, kit.glow.geometry, kit.glow.material].forEach((x) => x.dispose());
    },
    [kit],
  );
  useFrame(() => lift(lid.current!, glow.current!, body.current!, kit.uAmount));
  // Point at the closed processor and the lid stirs; click it and the page scrolls inside.
  const door = {
    onPointerMove(e: ThreeEvent<PointerEvent>) {
      e.stopPropagation();
      if (hovering(e)) point({ hand: shut(), peek: shut() });
    },
    onPointerOut: () => point(),
    onClick(e: ThreeEvent<MouseEvent>) {
      e.stopPropagation();
      if (shut() && clicked(e)) onOpen();
    },
  };

  return (
    <>
      <group ref={body}>
        {kit.still.map(([geometry, material], i) => (
          <mesh key={i} geometry={geometry} material={material} castShadow receiveShadow {...(i < WALLS ? { name: SOLID, ...door } : { raycast: () => {} })} />
        ))}
      </group>
      <mesh ref={glow} geometry={kit.glow.geometry} material={kit.glow.material} renderOrder={3} raycast={() => {}} />
      <mesh ref={lid} geometry={kit.lid.geometry} material={kit.lid.material} name={SOLID} castShadow receiveShadow frustumCulled={false} raycast={meetLid} {...door} />
    </>
  );
}

const GONE = 40;
const CITY_LIGHT = 0.6;
function lift(lid: THREE.Mesh, glow: THREE.Mesh, body: THREE.Group, amount: { value: number }) {
  const { lid: h, apart } = rigState;
  const smooth = THREE.MathUtils.smoothstep;
  lid.visible = h < GONE;
  lid.position.y = h;
  // it leaves its seat front edge first, and is level again by the time it's clear
  lid.rotation.x = -0.045 * smooth(h, 0, 0.7) * (1 - smooth(h, 1.5, 7));
  lid.castShadow = h < 26;
  // the light inside: a bright line at first, then only what the city gives
  amount.value = 1.5 * smooth(h, 0.02, 0.4) * (1 - smooth(h, 0.62, 2.1));
  glow.visible = amount.value > 0.001;
  glow.position.y = SEAT - 0.14;
  glow.scale.y = h + 0.5;
  // with the lid away the city itself lights the frame around it, the more so the lower the house lights are
  const city = smooth(h, 8, 26);
  uSpill.value.set(Math.max(smooth(h, 0.02, 0.6) * (1 - 0.8 * smooth(h, 1.4, 8)) * (1 - smooth(h, 12, 26)), CITY_LIGHT * city * uRise.value * (1 - uHouse.value)), LID / 2 + (12.3 - LID / 2) * city);
  uUnder.value = 1.1 * smooth(h, 0.02, 0.5) * (1 - 0.55 * smooth(h, 1, 6)) * (1 - smooth(h, 10, 26));
  body.position.y = -apart * DROP;
}
