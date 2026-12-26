import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { fillet, shell, slab, turned } from "./forms";
import { TOTAL } from "./plan";

// The processor's parts: a substrate with its small capacitors, a metal ring round the die, and a stepped nickel lid.
// The die in the middle, with its top at y = 0, is the city's ground (City.tsx). Used full size and in miniature.

export const SUBSTRATE = 32;
export const LID = 27.6;
const CAVITY = 25.2;
export const SEAT = 0.62; // where the lid rests
const STEP = 1.66; // from the lid's edge to its raised middle
const RAISED = LID - STEP * 2;
export const SOCKET = 37.6;

const SIDES = [0, 1, 2, 3].map((k) => new THREE.Matrix4().makeRotationY((k * Math.PI) / 2));
const round4 = (g: THREE.BufferGeometry) => {
  const all = SIDES.map((m) => g.clone().applyMatrix4(m));
  g.dispose();
  return mergeGeometries(all);
};

export const substrateGeometry = () => shell(SUBSTRATE, SUBSTRATE, 0.7, [[0, -0.86], [0, -0.36], ...fillet([0, -0.36], [0.06, -0.3], 2)], { cap: 1 });
export const ringGeometry = () =>
  shell(LID, LID, 2.1, [[0, -0.3], ...fillet([0, SEAT - 0.1], [0.09, SEAT - 0.01]), ...fillet([1.1, SEAT - 0.01], [(LID - CAVITY) / 2, SEAT - 0.11], 5, true), [(LID - CAVITY) / 2, -0.3]], { seg: 10 });

export function lidGeometry() {
  const wall = shell(
    LID,
    LID,
    2.1,
    [[1.35, 0.98], [1.2, SEAT], [0, SEAT], ...fillet([0, 0.88], [0.09, 0.98]), ...fillet([1.24, 0.98], [1.46, 1.18], 5, true), ...fillet([1.46, 1.44], [STEP, 1.62], 6)],
    { seg: 12, cap: 1 },
  );
  const ceiling = shell(LID, LID, 2.1, [[1.35, 0.98]], { seg: 12, cap: -1 });
  return mergeGeometries([wall, ceiling]);
}

// Two staggered rows of capacitors on each side, in banks, clear of the corners.
export function passives() {
  const at: [number, number][] = [];
  for (const [row, z, start] of [[0, 14.42, -12.5], [1, 15.06, -12.27]] as const)
    for (let k = 0; k < 52; k++) {
      const bank = Math.floor(k / 9);
      const x = start + k * 0.46 + bank * 0.5;
      if (x < 12.6 && !(row && bank % 2)) at.push([x, z]);
    }
  const body = mergeGeometries(at.map(([x, z]) => slab(0.2, 0.17, 0.36, 0.03, 0.015, 1).translate(x, -0.3, z)));
  const ends = mergeGeometries(at.flatMap(([x, z]) => [-1, 1].map((s) => slab(0.215, 0.185, 0.1, 0.03, 0.02, 1).translate(x, -0.3, z + s * 0.15))));
  return { body: round4(body), ends: round4(ends) };
}

// The frame that holds the processor on the board, and the screws in its corners.
export const socketGeometry = () => {
  const w = (SOCKET - SUBSTRATE - 0.5) / 2;
  return shell(SOCKET, SOCKET, 2.7, [[0, -1.02], ...fillet([0, -0.6], [0.1, -0.48]), ...fillet([w - 0.1, -0.48], [w, -0.6], 4, true), [w, -1.02]], { seg: 10 });
};
export function screwGeometry() {
  const head = turned([[0.62, 0], [0.62, 0.16], [0.52, 0.26], [0.3, 0.29], [0.3, 0.12], [0, 0.12]], 32);
  const s = SOCKET / 2 - 1.5;
  const all = [[s, s], [-s, s], [s, -s], [-s, -s]].map(([x, z]) => head.clone().translate(x, -0.5, z));
  head.dispose();
  return mergeGeometries(all);
}

// ---- What's engraved on the lid. The square is a working code: point a phone at it and it opens this site.
const CODE = "1fc357f 1044b41 175535d 1750e5d 175815d 105ba41 1fd557f 18500 17c5f7c 1d38122 114e6db 83c581 7dfcf7 170882a 124367b 15b62b1 17e3bf4 11918 1fcdd57 105d11b 1750ff4 17560df 175130d 1041739 1fdcc7f"
  .split(" ")
  .map((r) => parseInt(r, 16));

function engrave(c: HTMLCanvasElement) {
  const g = c.getContext("2d")!;
  const sans = getComputedStyle(document.body).getPropertyValue("--font-sans-face").trim() || "sans-serif";
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#000";
  g.fillRect(0, 0, c.width, c.height);
  g.scale(c.width / RAISED, c.width / RAISED); // in the lid's own units from here on
  g.fillStyle = "#fff";
  const [l, r, b] = [1.5, RAISED - 1.5, RAISED - 1.6];
  const write = (text: string, x: number, y: number, size: number, align: CanvasTextAlign = "left", weight = 400, space = 0) => {
    g.font = `${weight} ${size}px ${sans}`;
    g.letterSpacing = `${space}px`;
    g.textAlign = align;
    g.fillText(text, x, y);
  };
  write("Ryan Gupta", l - 0.14, b - 1.62, 3.1, "left", 500, -0.07);
  write("Software engineer", l, b, 1.12);
  write("RG–2026", r, 2.3, 0.86, "right");
  write(`${TOTAL.lines.toLocaleString("en-US")} lines of code`, r, 3.45, 0.86, "right");
  write(`${TOTAL.files} files`, r, 4.6, 0.86, "right");
  g.beginPath(); // which way round it goes in the socket
  g.moveTo(0.34, RAISED - 0.34);
  g.lineTo(0.34, RAISED - 1.05);
  g.lineTo(1.05, RAISED - 0.34);
  g.fill();
  const cell = 3.2 / 25;
  CODE.forEach((row, y) => {
    for (let x = 0; x < 25; x++) if ((row >> (24 - x)) & 1) g.fillRect(r - 3.2 + x * cell, b - 3.2 + y * cell, cell + 0.004, cell + 0.004);
  });
}
export function engraving() {
  const c = document.createElement("canvas");
  c.width = c.height = 2560;
  const t = new THREE.CanvasTexture(c);
  t.format = THREE.RedFormat;
  t.anisotropy = 16;
  engrave(c);
  document.fonts.ready.then(() => {
    engrave(c);
    t.needsUpdate = true;
  });
  return t;
}

// The lid's finish: satin metal with a fine grain, engraved darker and rougher. Underneath, the city's lights play on it.
export const LID_GLSL = {
  vertex: "varying vec3 vOn; varying vec3 vFace;",
  place: "vOn = position; vFace = normal;",
  fragment: /* glsl */ `
    uniform sampler2D uEtch; uniform sampler2D uCity; uniform float uUnder; varying vec3 vOn; varying vec3 vFace;
    float grain(float p) { return fract(sin(p * 127.1) * 43758.5453); }
    float brushed(vec2 p) { float a = p.y * 34.0, w = fwidth(a), i = floor(a); return mix(mix(grain(i), grain(i + 1.0), smoothstep(0.0, 1.0, fract(a))), 0.5, smoothstep(0.3, 1.0, w)); }`,
  surface: /* glsl */ `
    float etched = vFace.y > 0.5 ? texture2D(uEtch, vec2(vOn.x, -vOn.z) / ${RAISED.toFixed(2)} + 0.5).r * step(max(abs(vOn.x), abs(vOn.z)), ${(RAISED / 2).toFixed(2)}) : 0.0;
    roughnessFactor += (brushed(vOn.xz) - 0.5) * 0.14;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.022, 0.021, 0.02), etched * 0.96);
    roughnessFactor = mix(roughnessFactor, 0.7, etched);`,
  glow: /* glsl */ `
    if (vFace.y < -0.5) {
      vec2 at = vOn.xz / 24.0 + 0.5;
      float lights = 0.0;
      for (int k = 0; k < 6; k++) { float a = float(k) * 2.4; lights += texture2D(uCity, at + vec2(cos(a), sin(a)) * 0.012 * float(k)).g; }
      totalEmissiveRadiance += vec3(1.0, 0.7, 0.42) * uUnder * (0.12 + lights * 0.22) * (1.0 - 0.5 * length(vOn.xz) / 18.0);
    }`,
};
