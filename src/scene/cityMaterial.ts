import * as THREE from "three";
import { HUES } from "@/content/hues";
import { RISE_GLSL, uRise, uTime } from "./materials";
import { DIE_SIZE, FLOOR, type Plan } from "./plan";

// One material draws the whole city. Façades, rooms, roofs and pavements are worked out per pixel from the building's
// own data, so every storey is where the plan puts it and nothing needs a texture file. Rooms behind the glass have
// real depth: the shader follows the view ray in until it meets a wall, the floor or the ceiling.

type Uniform<T> = { value: T };
type Look = {
  uRise: Uniform<number>; // 0 bare plan, 1 built
  uDetail: Uniform<number>; // 0 plain massing model, 1 finished façades
  uNight: Uniform<number>; // 0 daylight, 1 every lamp on
  uInverse: Uniform<THREE.Matrix4>;
};
export const uNight = { value: 0.6 };
export const uDetail = { value: 1 };
export const uHover = { value: -1 }; // the file under the pointer: all its lights go on
export const uLit = { value: new Array<number>(8).fill(0) }; // how far each district is picked out, by its place in the plan
export const uRest = { value: 0 }; // and how far that turns the others down
export const uAtlas = { value: 0 }; // seen as a map, every district's lamps lean toward its project's colour
export const uKind = { value: new THREE.Vector2(-1, 0) }; // a language, and how far the others are dimmed
export const uCity = { value: null as THREE.Texture | null };

const HEAD = /* glsl */ `
  attribute vec2 aWall; attribute vec4 aSite; attribute vec4 aData; attribute vec4 aTint;
  uniform mat4 uInverse;
  flat varying vec4 vSite; flat varying vec4 vData; flat varying vec3 vTint; flat varying float vBay;
  varying float vAlong; varying vec3 vPos; varying vec3 vEye; varying vec3 vNor;
`;
// Buildings grow storey by storey: every vertex above the current height waits at it.
const GROW = /* glsl */ `
  float grown = aSite.w < -0.5 ? 1.0 : riseAt(aSite.xy);
  transformed.y = min(position.y, grown * aSite.z + 0.02) + max(0.0, position.y - aSite.z - 0.02) * smoothstep(0.9, 1.0, grown);
`;

const SURFACE = /* glsl */ `
  uniform sampler2D uCity; uniform float uRise; uniform float uTime; uniform float uNight; uniform float uDetail; uniform float uHover; uniform float uLit[8]; uniform float uRest; uniform float uAtlas; uniform vec2 uKind; uniform vec3 uHues[8];
  flat varying vec4 vSite; flat varying vec4 vData; flat varying vec3 vTint; flat varying float vBay;
  varying float vAlong; varying vec3 vPos; varying vec3 vEye; varying vec3 vNor;
  const float FLOOR = ${FLOOR};
  vec3 sBase; vec3 sGlow; vec3 sBend; float sRough; float sMetal; float sAo; float sDone; float sChosen; float sPick; vec3 sHue;

  float h11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
  float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + 1.0), f.x), f.y); }
  // a repeating line of width w, fading to its average before it can shimmer
  float lines(float x, float w) { float a = fwidth(x); float d = abs(fract(x) - 0.5) * 2.0; return mix(smoothstep(1.0 - w - a, 1.0 - w + a, d), w, smoothstep(0.3, 0.8, a)); }

  // How each district builds, in the order of the plan. Openings are left, sill, right, head, within one bay of one storey.
  const vec4 OPEN[8] = vec4[8](
    vec4(0.17, 0.09, 0.83, 1.0),  // bronze ribs, glass from floor to ceiling
    vec4(-1.0, 0.36, 2.0, 0.93),  // white bands, windows all the way along
    vec4(0.13, 0.12, 0.87, 0.88), // a deep concrete frame
    vec4(0.27, 0.12, 0.73, 0.9),
    vec4(0.09, 0.16, 0.91, 0.94), // dark, in a diagonal frame once it's tall
    vec4(0.06, 0.32, 0.94, 0.86), // strips between metal panels
    vec4(0.16, 0.1, 0.84, 0.86),  // arches
    vec4(0.09, 0.1, 0.91, 0.92)); // an exact grid
  const vec3 PANE[8] = vec3[8](vec3(0.17, 0.27, 0.22), vec3(0.34, 0.35, 0.35), vec3(0.27, 0.25, 0.31), vec3(0.3, 0.24, 0.18), vec3(0.25, 0.16, 0.18), vec3(0.28, 0.33, 0.37), vec3(0.3, 0.27, 0.21), vec3(0.22, 0.22, 0.23));
  const vec2 FRAME[8] = vec2[8](vec2(0.9, 0.36), vec2(0.0, 0.5), vec2(0.0, 0.8), vec2(0.0, 0.8), vec2(0.6, 0.42), vec2(0.8, 0.4), vec2(0.0, 0.82), vec2(0.25, 0.5)); // metal, rough

  // An opening along one axis, s bays or storeys wide.
  float slot(float x, float s, vec2 o, float w) {
    x = fract(x / s);
    w *= 0.6 / s;
    return smoothstep(o.x - w, o.x + w, x) * (1.0 - smoothstep(o.y - w, o.y + w, x));
  }
  // Who's still in: how bright a window is, and its own random number. Now and then a light changes.
  vec2 inside(vec2 id, float busy) {
    vec3 who = vec3(id, vSite.w);
    float r = h13(who);
    float turn = floor(uTime * 0.03 + r * 9.0);
    return vec2(step(h13(who + turn * 7.0 + 3.1), busy * (0.35 + 1.3 * h12(vec2(id.y, vSite.w + 17.0)))) * (0.4 + 1.7 * r * r), r);
  }

  void facade(int mat, float seed) {
    int here = int(vData.y + 0.5) % 8;
    float style = fract(seed * 7.0);
    vec2 g = vec2(vAlong, vPos.y / FLOOR);
    vec2 fw = fwidth(g);
    bool shop = g.y < 1.0;
    vec4 o = OPEN[here];
    if (mat == 0) o.y += (style - 0.5) * 0.12;
    if (mat == 1) o = here == 3 ? vec4(0.24, 0.16, 0.76, 0.9) : here == 2 ? vec4(0.2, 0.22, 0.8, 0.8) : vec4(0.25, 0.18, 0.75, 0.86);
    if (mat == 2) o = vec4(-1.0, 0.38, 2.0, 0.94);
    if (mat == 3) o = vec4(0.23, 0.26, 0.77, 0.8);
    if (shop) o = vec4(0.07, 0.0, 0.93, 0.82);

    // Seen from further off, windows are drawn two, four, eight together, so a tower always has windows and never
    // averages out to a plain block. Each step fades into the next.
    vec2 lod = log2(max(fw * 4.4, 1.0));
    vec2 S = exp2(floor(lod));
    vec2 k = smoothstep(0.2, 1.0, fract(lod));
    float far = clamp(max(lod.x, lod.y), 0.0, 1.0);
    if (shop) { S.y = 1.0; k.y = 0.0; }
    vec2 id = floor(g);
    vec2 f = g - id;
    float win = mix(slot(g.x, S.x, o.xz, fw.x), slot(g.x, S.x * 2.0, o.xz, fw.x), k.x) * mix(slot(g.y, S.y, o.yw, fw.y), slot(g.y, S.y * 2.0, o.yw, fw.y), k.y);
    float near = 1.0 - far;

    // the parts that belong to one district only
    vec3 wall = vTint * (0.9 + 0.16 * noise(vec2(vAlong * 0.6, g.y * 0.35) + vSite.w));
    vec2 finish = mat == 0 ? FRAME[here] : vec2(0.0, 0.84);
    float brace = 0.0;
    if (mat == 0 && here == 4 && !shop && vSite.z > 0.6) {
      vec2 q = vec2(vAlong * 0.25, g.y / 6.0);
      brace = max(lines(q.x + q.y, 0.11), lines(q.x - q.y, 0.11));
      win *= 1.0 - brace;
    }
    if (mat == 0 && here == 6 && !shop && near > 0.0) {
      vec2 p = vec2((f.x - 0.5) / (o.z - 0.5), max(0.0, f.y - 0.56) / (o.w - 0.56));
      win *= mix(1.0, 1.0 - smoothstep(1.0 - fw.x * 2.0, 1.0 + fw.x * 2.0, length(p)), near);
    }
    if (mat == 1 && here == 2) win *= step(0.3, h13(vec3(floor(g / S), vSite.w + 5.0))); // here and there a blank panel
    if (mat == 1 && here == 3) {
      // stone piers, with dark bronze between one window and the next
      float bay = slot(g.x, S.x, o.xz, fw.x);
      wall = mix(wall, vec3(0.06, 0.04, 0.03), bay * 0.85);
      wall *= 1.0 + 0.18 * step(0.75, fract(id.x * 0.25)) * near;
    }
    if (mat <= 1 && vSite.z > 0.95 && !shop) {
      // tall buildings have a plant floor behind louvres every so often
      float level = mod(id.y + floor(seed * 5.0), 17.0);
      if (level > 14.5) { win = 0.0; wall = vTint * 0.3 * (1.0 - 0.6 * lines(g.y * 5.0, 0.5)); }
    }
    win *= sDone;

    // follow the view into the room behind the pane
    vec3 v = normalize(vEye);
    float room = 0.7;
    float blind = 0.0;
    if (near > 0.0 && mat != 2) {
      vec3 d = vec3(dot(v, vec3(-vNor.z, 0.0, vNor.x)) / vBay, v.y / FLOOR, max(0.02, -dot(v, vNor) / 0.07));
      vec3 to = (step(0.0, d) - vec3(f, 0.0)) / d;
      float t = min(min(to.x, to.y), to.z);
      vec3 hit = vec3(f, 0.0) + d * t;
      float deep = to.y <= t ? (d.y > 0.0 ? 1.35 : 0.34) : to.z <= t ? (hit.y < 0.36 ? 0.4 : 0.78) : 0.56;
      float drawn = max(0.0, h13(vec3(id, vSite.w + 2.0)) * 1.8 - 1.0); // how far down the blind is
      blind = shop ? 0.0 : step(o.w - (o.w - o.y) * drawn, f.y);
      room = mix(room, mix(deep * (1.2 - 0.6 * hit.z), 0.62, blind), near);
    }

    float group = mat == 0 ? 1.0 + floor(seed * 2.99) : mat == 2 ? 3.0 : 1.0; // offices run across several bays
    float busy = mix(0.16, 0.5, h11(vSite.w + 9.0)) * (mat == 1 || mat == 3 ? 0.7 : 1.0);
    if (here == 4) busy *= 0.7;
    busy = mix(busy, 0.72, sChosen);
    vec2 a = floor(g / S);
    if (S.x < 1.5) a.x = floor(a.x / group);
    vec2 b = floor(g / (S * 2.0)) + 71.0;
    vec2 l = mix(mix(inside(a, busy), inside(vec2(b.x, a.y), busy), k.x), mix(inside(vec2(a.x, b.y), busy), inside(b, busy), k.x), k.y);
    if (shop) l = vec2(mix(step(0.24, h12(vec2(floor(id.x / 4.0), vSite.w))), 0.76, far) * 1.7, 0.5);
    float picked = step(abs(vSite.w - uHover), 0.5);
    float lit = max(l.x, picked * 1.2);
    vec3 warm = mix(vec3(1.0, 0.5, 0.18), vec3(1.0, 0.79, 0.54), l.y) * 1.2;
    warm = mix(warm, sHue * 1.25, 0.12 * uAtlas + 0.47 * sPick);

    // the glass is set back: it's darker under the lintel, and each pane hangs a hair out of true
    float edge = pow(1.0 - clamp(-dot(v, vNor), 0.0, 1.0), 4.0);
    float lintel = near * (1.0 - smoothstep(0.0, 0.16, o.w - f.y));
    vec3 pane = (mat == 0 ? mix(PANE[here], vTint, 0.16) : vec3(0.2, 0.2, 0.2)) * (1.0 - 0.6 * lintel);
    sBase = mix(wall, pane, win);
    sRough = mix(finish.y, 0.07, win);
    sMetal = mix(finish.x, 0.9, win);
    vec2 tilt = (vec2(h13(vec3(a, vSite.w + 0.7)), h13(vec3(a, vSite.w + 5.3))) - 0.5) * 0.06 * win;
    // ribs and bands are rounded, so each has a lit side
    float across = f.x < 0.5 ? f.x / max(o.x, 0.01) : (f.x - 1.0) / max(1.0 - o.z, 0.01);
    if (mat == 0 && here == 0) tilt.x -= clamp(across, -1.0, 1.0) * 0.75 * (1.0 - win) * near;
    if (mat == 0 && here == 1) tilt.y += (f.y / o.y * 2.0 - 1.0) * 0.5 * (1.0 - win) * near * step(f.y, o.y);
    if (brace > 0.0) { sBase = mix(sBase, vTint * 1.5 + 0.03, brace); }
    sBend = vec3(-vNor.z * tilt.x, tilt.y, vNor.x * tilt.x);
    sGlow = warm * lit * room * win * (1.0 - 0.75 * edge) * (1.0 - 0.5 * lintel) * uNight * (1.0 + 0.8 * picked);
  }

  void surface() {
    int mat = int(vData.x + 0.5);
    float seed = h11(vSite.w * 0.731 + 2.17);
    int district = int(vData.y + 0.5) % 8;
    vec3 hue = uHues[district];
    sHue = hue;
    sPick = vData.y > 7.5 ? 0.0 : uLit[district]; // roads and the park belong to no one
    vec3 lampish = mix(vec3(1.0, 0.72, 0.42), hue, 0.16 + 0.24 * uAtlas + 0.42 * sPick);
    sChosen = max(sPick, uKind.y * step(abs(vData.w - uKind.x), 0.5));
    // the finish sweeps across the city from one corner to the other
    sDone = smoothstep(0.0, 0.16, uDetail * 1.18 - (dot(vPos.xz, vec2(0.59, 0.81)) + 14.4) / 28.8);
    vec4 around = texture2D(uCity, (vPos.xz + vNor.xz * 0.13) / ${DIE_SIZE.toFixed(1)} + 0.5);
    float near = around.r * 5.0; // how high the city stands here
    float lamp = around.g * uNight;
    sBase = vTint; sGlow = vec3(0.0); sBend = vec3(0.0); sRough = 0.85; sMetal = 0.0;

    if (mat <= 3) facade(mat, seed);
    else if (mat == 4) sBase *= 0.78 + 0.3 * noise(vPos.xz * 46.0) + 0.1 * noise(vPos.xz * 9.0);
    else if (mat == 5) { sBase *= 1.0 - 0.5 * lines(vPos.y * 95.0, 0.4) * step(abs(vNor.y), 0.5); sMetal = 0.5; sRough = 0.5; }
    else if (mat == 6) sBase = mix(vec3(0.05, 0.085, 0.03), vec3(0.13, 0.17, 0.06), noise(vPos.xz * 60.0));
    else if (mat == 8) { sBase = mix(vec3(0.014, 0.015, 0.019), vec3(0.2), max(lines(vPos.x * 32.0, 0.1), lines((vPos.z + vPos.y) * 20.0, 0.08))); sMetal = 0.3; sRough = 0.18; }
    else if (mat == 9) { sBase = vec3(0.1, 0.01, 0.005); sGlow = vec3(1.0, 0.1, 0.05) * (0.25 + 1.6 * pow(0.5 + 0.5 * sin(uTime * 2.2 + seed * 6.28), 6.0)) * uNight * 1.6; }
    else if (mat == 10) { vec2 q = vPos.xz * 22.0; sBase *= (0.86 + 0.2 * h12(floor(q))) * (1.0 - 0.3 * max(lines(q.x + 0.5, 0.08), lines(q.y + 0.5, 0.08))); }
    else if (mat == 11) sBase *= 0.62 + 0.62 * noise(vPos.xz * 34.0) * (0.7 + 0.5 * noise(vPos.xz * 5.0));
    else if (mat == 12) sRough = 0.6;
    else if (mat == 13) { sBase *= 0.78 + 0.34 * noise(vPos.xz * 3.1) + 0.16 * noise(vPos.xz * 70.0); sRough = 0.62; }
    else if (mat == 14) {
      vec2 q = vPos.xz * 9.0 + uTime * vec2(0.05, 0.03);
      sBase = vec3(0.2, 0.21, 0.2); sMetal = 0.92; sRough = 0.05;
      sBend = vec3(noise(q * 2.0) - 0.5, 0.0, noise(q * 2.0 + 40.0) - 0.5) * 0.09;
    }
    // a glazed storey with everything on: the top of a tower, or the gap between two of its volumes
    else if (mat == 15) { float bar = lines(vAlong, 0.2); sBase = mix(vec3(0.3), vTint * 0.4, bar); sRough = 0.2; sMetal = 0.4; sGlow = lampish * (1.0 - 0.85 * bar) * (0.62 + 0.25 * noise(vec2(vAlong * 0.7, seed * 40.0))) * uNight; }
    else if (mat == 16) {
      vec2 q = vec2(vPos.x, vPos.z + vPos.y) * 26.0;
      float bar = max(lines(q.x, 0.16), lines(q.y, 0.16));
      sBase = mix(vec3(0.16), vec3(0.3), bar); sMetal = 0.7; sRough = mix(0.08, 0.45, bar);
      sGlow = lampish * (1.0 - bar) * (0.16 + 0.5 * step(0.45, h12(floor(q / 3.0) + vSite.w))) * uNight * 0.75;
    }
    else if (mat == 17) { float w = vPos.x * 84.0; sBase = vec3(0.2, 0.125, 0.075) * (0.75 + 0.4 * h12(vec2(floor(w), seed * 50.0))) * (1.0 - 0.4 * lines(w + 0.5, 0.12)); sRough = 0.7; sGlow = sBase * lampish * 0.5 * uNight; }
    else if (mat == 18) { sBase = vec3(0.05, 0.1, 0.1); sRough = 0.05; sGlow = vec3(0.1, 0.21, 0.2) * (0.7 + 0.5 * noise(vPos.xz * 26.0 + uTime * 0.3)) * uNight; }
    // folded metal, its seams running down the slope; every tray has weathered a little differently
    else if (mat == 19) {
      vec2 q = vec2(abs(vNor.x) > abs(vNor.z) ? vPos.z : vPos.x, vPos.y) * vec2(44.0, 13.0);
      float tray = 1.0 - smoothstep(0.25, 0.9, fwidth(q.x) / 2.0);
      sBase *= mix(1.0, 0.78 + 0.44 * h12(vec2(floor(q.x / 2.0), floor(q.y) + seed * 30.0)), tray) * (1.0 - 0.42 * lines(q.x, 0.13)) * (1.0 - 0.3 * lines(q.y, 0.05));
      sMetal = 0.6; sRough = 0.46;
    }

    // canyons are dark at the bottom, and lamps warm what stands beside them
    sAo = 1.0 - 0.78 * smoothstep(-0.05, 1.0, (near - vPos.y) / (near * 0.9 + 0.35)) * smoothstep(0.0, 0.25, near);
    sGlow += (sBase + 0.02) * mix(vec3(1.0, 0.6, 0.3), hue, 0.3 * uAtlas + 0.5 * sPick) * (1.0 + 0.5 * uAtlas + 0.8 * sPick) * lamp * exp(-max(vPos.y, 0.0) * 7.0) * 2.4;
    // the tops of the tallest are floodlit, as a city's landmarks are, with a trace of the project's colour
    float up = vPos.y - (vSite.z - 0.3);
    float crown = vData.z * smoothstep(-0.35, 0.3, up) * step(abs(vNor.y), 0.5) * step(float(mat), 7.5);
    sGlow += (sBase + 0.015) / (0.35 + dot(sBase, vec3(0.4))) * mix(vec3(1.0, 0.72, 0.42), hue, 0.22 + 0.3 * uAtlas) * crown * (0.42 + 0.2 * uAtlas) * uNight;

    // The rest step back without going out: the city stays a city. A language is a chart, so there the others go lower.
    float rest = uRest * (1.0 - sPick), other = uKind.y * step(0.5, abs(vData.w - uKind.x));
    sGlow *= (1.0 - 0.45 * rest) * (1.0 - 0.82 * other) * (1.0 + 0.3 * uAtlas + 0.3 * sPick + 0.6 * (uKind.y - other));
    sBase *= (1.0 - 0.3 * rest) * (1.0 - 0.5 * other);
    // unfinished: a plain model, and before it's built, a plan in the projects' colours
    if (vSite.w > -0.5) {
      vec3 model = mix(hue * 0.8, vec3(0.6, 0.585, 0.56), 0.12 + 0.62 * uRise);
      sBase = mix(model, sBase, sDone);
      sGlow = mix(model * 0.16 * (1.0 - uRise), sGlow, sDone);
      sMetal *= sDone;
      sRough = mix(0.8, sRough, sDone);
    }
  }
`;

const uHues = { value: HUES.map((h) => new THREE.Color(h)) };

export function cityMaterial(look: Partial<Look> = {}) {
  const shared = { uRise, uNight, uDetail, uInverse: { value: new THREE.Matrix4() }, uTime, uCity, uHover, uLit, uRest, uAtlas, uKind, uHues, ...look };
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff" });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${RISE_GLSL}${HEAD}`)
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `vec3 transformed = position;
        ${GROW}
        vSite = aSite; vData = aData; vTint = aTint.rgb; vBay = aWall.y; vAlong = aWall.x; vPos = transformed; vNor = normal;
        vEye = transformed - (uInverse * vec4(cameraPosition, 1.0)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${SURFACE}`)
      .replace("#include <color_fragment>", "surface();\ndiffuseColor.rgb = sBase;")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = sRough;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = sMetal;")
      .replace("#include <normal_fragment_maps>", "normal = normalize(normal + mat3(viewMatrix) * sBend);")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += sGlow;")
      .replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse *= sAo;\nreflectedLight.indirectSpecular *= mix(sAo, 1.0, 0.25);");
  };
  m.customProgramCacheKey = () => "city";
  return m;
}

export function cityDepth(look: Partial<Look> = {}) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uRise, ...look });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${RISE_GLSL}\nattribute vec4 aSite;`)
      .replace("#include <begin_vertex>", `vec3 transformed = position;\n${GROW}`);
  };
  m.customProgramCacheKey = () => "city-depth";
  return m;
}

// The city seen from above, small and blurred: red is how high it stands, green how much lamp and shop light falls on
// the ground. The shader reads it for the shade in the streets, a trick that costs one texture look-up.
export function cityMap(plan: Plan) {
  const N = 512;
  const k = N / DIE_SIZE;
  const height = new Float32Array(N * N);
  const light = new Float32Array(N * N);
  const cells = (r: { x: number; z: number; w: number; d: number }, m: number, put: (i: number) => void) => {
    const [x0, x1] = [Math.round((r.x - m + DIE_SIZE / 2) * k), Math.round((r.x + r.w + m + DIE_SIZE / 2) * k)];
    const [z0, z1] = [Math.round((r.z - m + DIE_SIZE / 2) * k), Math.round((r.z + r.d + m + DIE_SIZE / 2) * k)];
    for (let z = Math.max(0, z0); z < Math.min(N, z1); z++) for (let x = Math.max(0, x0); x < Math.min(N, x1); x++) put(z * N + x);
  };
  for (const b of plan.buildings) {
    cells(b, 0, (i) => (height[i] = Math.max(height[i], b.h)));
    cells(b, 0.07, (i) => (light[i] = Math.max(light[i], 0.5)));
  }
  for (const l of plan.lamps) cells({ x: l.x, z: l.z, w: 0, d: 0 }, 0.09, (i) => (light[i] += 1.5));
  const blur = (src: Float32Array, radius: number) => {
    const tmp = new Float32Array(N * N);
    for (const [from, to, step, line] of [[src, tmp, 1, N], [tmp, src, N, 1]] as const)
      for (let a = 0; a < N; a++) {
        let sum = 0;
        for (let i = -radius; i < N; i++) {
          if (i + radius < N) sum += from[a * line + (i + radius) * step];
          if (i - radius - 1 >= 0) sum -= from[a * line + (i - radius - 1) * step];
          if (i >= 0) to[a * line + i * step] = sum / (radius * 2 + 1);
        }
      }
  };
  for (let n = 0; n < 2; n++) {
    blur(height, 4);
    blur(light, 2);
  }
  const data = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    data[i * 4] = Math.min(255, (height[i] / 5) * 255);
    data[i * 4 + 1] = Math.min(255, light[i] * 200);
  }
  const t = new THREE.DataTexture(data, N, N);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
