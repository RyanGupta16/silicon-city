"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { BOARD_Y, CHIPS, layBoard, printed } from "./circuit";
import { lit, made, spill } from "./materials";
import { rigState } from "./stations";

// The board the processor sits on (laid out in circuit.ts), and the names on its chips.

// Names, laser-marked: one sheet for all of them.
const [CELL_W, CELL_H] = [640, 256];
function drawNames(c: HTMLCanvasElement) {
  const g = c.getContext("2d")!;
  const sans = getComputedStyle(document.body).getPropertyValue("--font-sans-face").trim() || "sans-serif";
  g.fillStyle = "#000";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#fff";
  CHIPS.forEach(({ name }, i) => {
    const y = i * CELL_H;
    g.beginPath(); // pin 1
    g.arc(26, y + CELL_H - 30, 13, 0, Math.PI * 2);
    g.fill();
    g.font = `500 104px ${sans}`;
    g.letterSpacing = "-2px";
    g.fillText(name, 12, y + 118);
  });
}

function buildKit(gl: THREE.WebGLRenderer, few: boolean) {
  const { metal, matte, wiring, vias } = layBoard(few);
  // Lacquer over copper: planes of slightly different tone with a clear gap between them, stitched with small vias.
  const mask = spill(lit(gl, made("black", { color: "#1f2124", roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.42 }), 0.62), (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        float cell(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`,
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        {
          vec2 p = vAt.xz;
          float w = max(fwidth(p.x), fwidth(p.y));
          vec2 big = vec2(23.0, 17.0);
          vec2 q = p / big + vec2(floor(p.y / big.y) * 0.37, 0.0);
          vec2 f = fract(q), e = min(f, 1.0 - f) * big;
          float edge = min(min(e.x, e.y), (e.x + e.y - 1.6) * 0.7071);
          float plane = smoothstep(0.14 - w, 0.14 + w, edge);
          float tone = 0.86 + 0.3 * cell(floor(q));
          vec2 g = abs(fract(p / 1.9) - 0.5) * 1.9;
          float dotted = 1.0 - smoothstep(0.1 - w, 0.1 + w, length(g));
          dotted = mix(dotted, 0.02, smoothstep(0.12, 0.4, w)) * step(0.45, cell(floor(q) + 3.0)) * step(0.7, edge);
          diffuseColor.rgb *= mix(0.62, tone, plane);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.16, 0.1), dotted * 0.6);
        }`,
      );
  });
  const copper = spill(lit(gl, made("black", { color: "#43464c", roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 0.8), (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aLane; varying vec2 vLane;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLane = aLane;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vLane;").replace(
      "#include <alphamap_fragment>",
      /* glsl */ `{
        float w = fwidth(vLane.x);
        float d = abs(fract(vLane.x) - 0.5) * 2.0;
        diffuseColor.a = mix(1.0 - smoothstep(vLane.y - w, vLane.y + w, d), vLane.y, smoothstep(0.35, 1.0, w)) * 0.85;
      }`,
    );
  });
  const shiny = spill(lit(gl, new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 1, roughness: 0.36 }), 0.95));
  const dull = spill(lit(gl, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 }), 0.75));
  const gold = spill(lit(gl, made("gold", { roughness: 0.36 }), 0.9));
  const ink = spill(new THREE.MeshStandardMaterial({ color: "#8f9093", roughness: 0.8 }));

  const sheet = document.createElement("canvas");
  sheet.width = CELL_W;
  sheet.height = CELL_H * CHIPS.length;
  const names = new THREE.CanvasTexture(sheet);
  names.anisotropy = 16;
  const write = () => {
    drawNames(sheet);
    names.needsUpdate = true;
  };
  write();
  document.fonts.ready.then(write);
  const laser = spill(new THREE.MeshStandardMaterial({ color: "#96979b", roughness: 0.8, alphaMap: names, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const marks = CHIPS.map((c, i) => {
    const w = Math.min(c.w - 2, (c.d - 2) * (CELL_W / CELL_H));
    const g = new THREE.PlaneGeometry(w, (w * CELL_H) / CELL_W).rotateX(-Math.PI / 2);
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / CHIPS.length);
    return new THREE.Mesh(g.rotateY(c.turn ?? 0).translate(c.x, BOARD_Y + 0.1 + c.h + 0.01, c.z), laser);
  });

  const holes = new THREE.InstancedMesh(new THREE.RingGeometry(0.11, 0.27, 20).rotateX(-Math.PI / 2), gold, vias.length);
  const m = new THREE.Matrix4();
  vias.forEach(([x, z], i) => holes.setMatrixAt(i, m.makeTranslation(x, BOARD_Y + 0.012, z)));
  const mesh = (g: THREE.BufferGeometry, material: THREE.Material, cast = false) => {
    const o = new THREE.Mesh(g, material);
    o.castShadow = cast;
    return o;
  };
  const meshes: THREE.Mesh[] = [mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(0, BOARD_Y, 0), mask), mesh(wiring, copper), mesh(metal, shiny, true), mesh(matte, dull, true), mesh(printed(), ink), holes, ...marks];
  for (const o of meshes) {
    o.receiveShadow = true;
    o.frustumCulled = false;
    o.raycast = () => {};
  }
  return { meshes, trash: [mask, copper, shiny, dull, gold, ink, laser, names, ...meshes.map((x) => x.geometry)] };
}

export default function Board({ few }: { few: boolean }) {
  const root = useRef<THREE.Group>(null);
  const gl = useThree((s) => s.gl);
  const kit = useMemo(() => buildKit(gl, few), [gl, few]);
  useLayoutEffect(() => {
    const g = root.current!;
    g.add(...kit.meshes);
    return () => {
      g.remove(...kit.meshes);
      kit.trash.forEach((x) => x.dispose());
    };
  }, [kit]);
  useFrame(() => void (root.current!.position.y = -rigState.apart * 7.2));
  return <group ref={root} />;
}
