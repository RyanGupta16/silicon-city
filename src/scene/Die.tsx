"use client";

import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Floorplan } from "./floorplan";
import type { Palette } from "./palettes";
import { prefersReducedMotion, rigState } from "./stations";

const FOG_DENSITY = 0.022;
// Shared, per-frame uniforms (module scope so the React Compiler lets us mutate them).
const uTime = { value: 0 };
// Reduced motion: shader time stands still (a lit, frozen city).
const STILL = prefersReducedMotion();
const uFocus = { value: [0, 0, 0, 0, 0, 0, 0] };
const uDim = { value: 0 };
const uLift = { value: 0 };

const common = /* glsl */ `
  uniform vec3 uFog; uniform float uFogDensity; uniform float uTime;
  uniform vec3 uCopper; uniform vec3 uSignal; uniform vec3 uBody; uniform vec3 uGround;
  uniform vec4 uDist[7]; uniform float uFocus[7]; uniform float uDim; uniform vec3 uNeon[7]; uniform float uLift; uniform vec3 uHaze; uniform float uHalf;
  float bit(float flags, float b) { return mod(floor(flags / b), 2.0); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  // Animated display content shared by the rooftop holo-screens and facade video walls.
  float screenPattern(vec2 uv, float kind, float t) {
    if (kind < 0.25) { // bar chart, re-ranking
      float v = 0.2 + 0.7 * hash(vec2(floor(uv.x * 9.0), floor(t * 0.6 + kind * 40.0)));
      return step(uv.y, v) * step(0.2, fract(uv.x * 9.0)) * (0.6 + 0.4 * uv.y);
    }
    if (kind < 0.5) { // scrolling ticker text
      vec2 g = floor(vec2(uv.x * 26.0 + t * 4.0, uv.y * 5.0));
      return step(0.45, hash(g)) * step(fract(uv.y * 5.0), 0.55) * step(0.15, fract(uv.x * 26.0 + t * 4.0));
    }
    if (kind < 0.75) { // waveform
      float w = 0.5 + 0.3 * sin(uv.x * 14.0 + t * 3.0) * sin(uv.x * 3.0 - t);
      return 1.0 - smoothstep(0.0, 0.05, abs(uv.y - w));
    }
    // pulsing logo rings
    float d = length((uv - 0.5) * vec2(2.0, 1.0));
    return smoothstep(0.8, 1.0, fract(d * 3.0 - t * 0.8)) * (1.0 - smoothstep(0.4, 0.6, d)) + 0.15 * step(d, 0.12);
  }

  // Each district's signature motif, tied to what its project does. Returns emission strength.
  // top = 1 on rooftops, 0 on walls and the ground.
  float signature(int id, vec3 w, float top) {
    vec4 r = uDist[id];
    vec2 q = w.xz - r.xy;
    float size = max(r.z, r.w);
    float t = uTime;
    if (id == 0) { // RecoverOps: a decision sweep crossing the ranked blocks
      float pos = fract(t * 0.22) * 1.6 - 0.3;
      float x = (q.x / r.z + 0.5 - pos) * 9.0; // x*x, not pow(): pow of a negative base is NaN in GLSL
      return exp(-x * x) * (0.3 + top * 1.4);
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
    return step(floor(uv.y * 8.0) + uv.x, fract(t * 0.1) * 9.0) * top * 0.9 * step(0.72, hash(floor(w.xz * 12.0)));
  }
`;

// Guard against stray NaN/Inf pixels, which bloom would blow up into white blobs.
const safeChunk = /* glsl */ `
  if (any(isnan(col)) || any(isinf(col))) col = vec3(0.0);
  col = clamp(col, 0.0, 12.0);
`;

const fogChunk = /* glsl */ `
  ${safeChunk}
  float camD = length(vWorld - cameraPosition);
  // light pollution: a warm haze lying low over the streets, thinning with height and off the die
  float overDie = 1.0 - smoothstep(uHalf, uHalf + 3.0, max(abs(vWorld.x), abs(vWorld.z)));
  col += uHaze * (1.0 - exp(-camD * 0.035)) * exp(-max(vWorld.y, 0.0) * 2.4) * overDie;
  float fogF = 1.0 - exp(-pow(camD * uFogDensity, 2.0));
  col = mix(col, uFog, fogF);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

// ---------- buildings, parks, sky bridges, bond pads ----------
const blockVert = /* glsl */ `
  attribute vec4 aData; // kind, district, seed, flags (see floorplan Part)
  varying vec3 vLocal; varying vec3 vNormal; varying vec3 vFaceN; varying vec3 vWorld; varying vec3 vSize; varying vec4 vData;
  void main() {
    vec3 pos = position;
    vec3 nrm = normal;
    #ifdef TWIST
      // twist and taper up the height (Shanghai Tower style); facade coordinates stay untwisted
      float a = position.y * (1.3 + aData.z * 1.2);
      float taper = mix(1.0, 0.6, position.y);
      mat2 rot = mat2(cos(a), sin(a), -sin(a), cos(a));
      pos.xz = rot * (pos.xz * taper);
      nrm.xz = rot * nrm.xz;
    #endif
    vec4 wp = modelMatrix * instanceMatrix * vec4(pos, 1.0);
    vLocal = position; vNormal = normalize(nrm); vFaceN = normal; vWorld = wp.xyz; vData = aData;
    vSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const blockFrag = /* glsl */ `
  uniform vec3 uAccent[7];
  ${common}
  varying vec3 vLocal; varying vec3 vNormal; varying vec3 vFaceN; varying vec3 vWorld; varying vec3 vSize; varying vec4 vData;

  float vnoise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  // 0 when a grid is resolved on screen, 1 when its cells shrink below a pixel (fade to the average → no moiré).
  float aaFade(vec2 c) { vec2 fw = fwidth(c); return smoothstep(0.3, 0.85, max(fw.x, fw.y)); }

  const vec3 WARM = vec3(1.0, 0.6, 0.28);   // tungsten apartments
  const vec3 COOL = vec3(0.72, 0.86, 1.0);  // LED offices

  void main() {
    int kind = int(vData.x + 0.5);
    int district = int(vData.y + 0.5);
    float seed = vData.z;
    bool billboard = bit(vData.w, 1.0) > 0.5;
    bool topTier = bit(vData.w, 2.0) > 0.5;
    vec3 neon = uNeon[district];
    vec3 accent = kind == 3 ? uCopper * 1.2 : uAccent[district];
    vec3 N = vNormal;
    vec3 V = normalize(cameraPosition - vWorld);
    float fres = pow(1.0 - abs(dot(N, V)), 3.0);
    vec3 p = vLocal * vSize; // y: 0..h of this tier, xz centred
    float y = vWorld.y;
    float base = y - p.y;    // height this tier starts at
    float top = step(0.5, N.y);
    bool glassy = kind == 0 || kind == 5;
    vec3 col;

    vec3 frame = kind == 2 ? vec3(0.03, 0.013, 0.009)   // brick
               : kind == 1 ? vec3(0.026, 0.021, 0.017)  // limestone
               : vec3(0.01, 0.011, 0.015);              // mullions

    // Facade coordinates for every shape: u runs along the wall, cu is the distance to the nearest corner
    // (LED strips), e is the roof's distance to its edge.
    vec3 FN = vFaceN;
    float u; float cu; float faceW; float lc; vec2 e;
    #ifdef ROUND
      float rad = 0.5 * vSize.x;
      u = atan(p.z, p.x) * rad;
      faceW = 6.2832 * rad;
      float seg = faceW / 8.0;
      cu = abs(fract(u / seg + 0.5) - 0.5) * seg;
      lc = u;
      e = vec2(rad - length(p.xz));
    #else
      faceW = abs(FN.x) > 0.5 ? vSize.z : vSize.x;
      lc = abs(FN.x) > 0.5 ? p.z : p.x;
      cu = 0.5 * faceW - abs(lc);
      #ifdef TWIST
        u = lc;
      #else
        u = abs(FN.x) > 0.5 ? vWorld.z : vWorld.x;
      #endif
      e = 0.5 * vSize.xz - abs(p.xz);
    #endif
    // some towers are nearly dark at night, some burn every floor
    float occ = hash(vec2(seed, 2.7));
    bool landmark = bit(vData.w, 128.0) > 0.5;
    float occK = landmark ? 1.3 : occ < 0.18 ? 0.3 : occ > 0.85 ? 1.9 : 1.0;

    if (kind == 9) {
      // maglev pylon: weathered concrete with a marker light at the top
      col = vec3(0.03, 0.029, 0.03) * (0.6 + 0.4 * abs(N.x)) + uCopper * 0.15 * exp(-y * 6.0);
      col += vec3(1.0, 0.1, 0.05) * 2.0 * step(vSize.y - 0.02, p.y) * step(0.5, fract(uTime * 0.5 + seed));
    } else if (kind == 3) {
      // bond pads, now the piers along the waterfront
      vec2 e = 0.5 * vSize.xz - abs(p.xz);
      float rim = 1.0 - smoothstep(0.0, 0.04, min(e.x, e.y));
      col = uCopper * 0.16 + accent * rim * 1.2;
      if (N.y < 0.5) col = uCopper * 0.08;
    } else if (kind == 4) {
      // parks: tree canopy, winding paths with lamps, and a reservoir in Central Park
      vec2 w = vWorld.xz;
      float n = vnoise(w * 22.0) * 0.55 + vnoise(w * 64.0) * 0.45;
      col = mix(vec3(0.003, 0.007, 0.004), vec3(0.011, 0.022, 0.01), smoothstep(0.3, 0.75, n));
      // winding paths follow contour lines of a noise field; lamps dot them
      float pn = vnoise(w * 2.6 + seed * 17.0) + 0.5 * vnoise(w * 5.3);
      float path = abs(fract(pn * 3.0) - 0.5);
      float pathM = 1.0 - smoothstep(0.015, 0.035, path);
      col = mix(col, vec3(0.028, 0.026, 0.024), pathM);
      vec2 lc = floor(w * 30.0);
      col += WARM * pathM * step(0.88, hash(lc)) * 0.9;
      if (vSize.z > 2.5) {
        vec2 q = (p.xz - vec2(0.0, vSize.z * 0.18)) / (vSize.xz * vec2(0.3, 0.14));
        float lake = 1.0 - smoothstep(0.95, 1.0, length(q));
        float glint = step(0.994, hash(floor(w * 90.0) + floor(uTime * 3.0)));
        vec3 water = vec3(0.004, 0.006, 0.012) + fres * vec3(0.02, 0.02, 0.035) + COOL * glint * 0.6;
        col = mix(col, water, lake);
      }
      col += WARM * 0.12 * (1.0 - smoothstep(0.0, 0.03, min(e.x, e.y))); // park-edge streetlights
      if (N.y < 0.5) col = vec3(0.03, 0.03, 0.03);
    } else if (kind == 6) {
      // 3050 sky bridge: a lit glass tube
      float rib = smoothstep(0.35, 0.5, abs(fract(vWorld.x * 60.0) - 0.5));
      col = uSignal * (0.5 + 0.5 * fres) + uSignal * rib * 0.8;
      col += uSignal * 2.0 * (1.0 - smoothstep(0.0, 0.006, abs(p.y - vSize.y * 0.5)));
    } else if (N.y > 0.5) {
      // roofs: tar, mechanical plant, parapet; helipads on the glass towers
      col = glassy ? vec3(0.02, 0.022, 0.028) : kind == 1 ? vec3(0.032, 0.028, 0.026) : vec3(0.02, 0.017, 0.016);
      float edge = 1.0 - smoothstep(0.0, 0.012, min(e.x, e.y));
      vec2 hc = vWorld.xz * 22.0;
      float plant = step(0.7, hash(floor(hc) + seed * 13.0)) * step(abs(fract(hc.x) - 0.5), 0.32) * step(abs(fract(hc.y) - 0.5), 0.32);
      col = mix(col, vec3(0.05, 0.05, 0.055), plant * (1.0 - aaFade(hc)) * step(0.03, min(e.x, e.y)));
      col = mix(col, frame * 1.2, edge);
      float inner = step(0.025, min(e.x, e.y));
      if (bit(vData.w, 4.0) > 0.5) {
        // green roof: planters and a string of fairy lights
        float g = vnoise(vWorld.xz * 90.0);
        col = mix(col, mix(vec3(0.004, 0.01, 0.004), vec3(0.012, 0.028, 0.01), g), inner);
        col += WARM * step(0.95, hash(floor(vWorld.xz * 70.0))) * inner * 0.6;
      } else if (bit(vData.w, 8.0) > 0.5) {
        // solar array: dark blue cells catching the sky
        vec2 sc = vWorld.xz * vec2(40.0, 20.0);
        vec2 sf = abs(fract(sc) - 0.5);
        float cell = step(max(sf.x, sf.y), 0.42) * (1.0 - aaFade(sc) * 0.5);
        col = mix(col, vec3(0.008, 0.014, 0.04) + vec3(0.02, 0.03, 0.06) * fres, cell * inner);
      } else if (bit(vData.w, 16.0) > 0.5) {
        // rooftop infinity pool, lit in the district colour
        float pool = step(0.38 * min(vSize.x, vSize.z), min(e.x, e.y));
        float ripple = 0.75 + 0.25 * sin(vWorld.x * 140.0 + uTime * 2.0) * sin(vWorld.z * 120.0 - uTime * 1.7);
        col = mix(col, mix(neon, uSignal, 0.4) * 0.55 * ripple, pool);
      }
      if (glassy && topTier && min(vSize.x, vSize.z) > 0.22 && y > 1.5 && bit(vData.w, 16.0) < 0.5) {
        float r = length(p.xz);
        float ring = 1.0 - smoothstep(0.004, 0.008, abs(r - 0.07));
        col += uSignal * ring * 1.4 * (0.6 + 0.4 * sin(uTime * 2.0 + seed * 6.28));
      }
      col += accent * edge * 0.18; // district identity, faint from the street
      if (landmark && vSize.y < 0.1) {
        // landmark plaza: pale paving with neon inlays tracing squares out from the tower
        float sqd = max(abs(p.x) / vSize.x, abs(p.z) / vSize.z);
        col = vec3(0.045, 0.042, 0.045) + neon * (1.0 - smoothstep(0.0, 0.02, abs(fract(sqd * 5.0 - uTime * 0.25) - 0.5) - 0.46)) * 0.9;
        col += neon * edge * 1.5;
      }
    } else {
      // facades: floors and window bays, lit at random, whole floors on or off like real offices
      float floorH = kind == 2 ? 0.045 : kind == 1 ? 0.038 : 0.03;
      float bayW = kind == 2 ? 0.05 : kind == 1 ? 0.034 : 0.026;
      vec2 half_ = glassy ? vec2(0.44, 0.4) : kind == 1 ? vec2(0.26, 0.3) : vec2(0.24, 0.28);
      vec2 wc = vec2(u / bayW, y / floorH);
      vec2 cid = floor(wc);
      vec2 f = abs(fract(wc) - 0.5);
      float pane = (1.0 - smoothstep(half_.x - 0.05, half_.x, f.x)) * (1.0 - smoothstep(half_.y - 0.05, half_.y, f.y));
      float floorOcc = hash(vec2(cid.y, seed * 57.0 + FN.x * 3.0 + FN.z * 7.0));
      float h1 = hash(cid + seed * 91.0 + FN.xz * 13.0);
      float litP = (glassy ? 0.42 : kind == 1 ? 0.34 : 0.3) * occK;
      float lit = step(h1, litP * (0.25 + 1.5 * floorOcc * floorOcc));
      float tone = hash(cid * 1.7 + seed);
      vec3 light = mix(WARM, mix(COOL, neon, 0.22), glassy ? step(0.3, tone) : step(0.85, tone)) * (0.55 + 0.5 * hash(cid + 3.3));
      float fade = aaFade(wc);
      pane = mix(pane, 4.0 * half_.x * half_.y, fade);
      lit = mix(lit, min(litP, 1.0) * 0.4, fade);
      light = mix(light, (glassy ? mix(WARM, COOL, 0.45) : WARM) * 0.75, fade);
      // unlit glass reflects the violet night sky and the glow of the streets below
      vec3 refl = (vec3(0.012, 0.014, 0.024) + fres * (glassy ? vec3(0.022, 0.02, 0.036) : vec3(0.008))) * mix(1.0, 0.45, fade)
                + uCopper * 0.05 * exp(-y * 1.6);
      vec3 win = refl + light * lit * 1.05;
      win += uSignal * step(0.996, h1) * (1.0 - fade) * 1.8; // a few 3050 holo-panes
      float shade = 0.6 + 0.4 * abs(dot(N, normalize(vec3(0.6, 0.0, 0.8))));
      col = mix(frame * shade * mix(1.0, 0.55, fade), win, pane);
      col += uCopper * 0.22 * exp(-y * 7.0) * (1.0 - pane); // sodium uplight from the street

      if (base < 0.001 && y < 0.032) {
        // ground-floor storefronts
        float sc = floor(u / 0.07);
        float open = step(0.3, hash(vec2(sc, seed * 5.0)));
        float glassM = step(0.006, y) * step(abs(fract(u / 0.07) - 0.5), 0.4);
        vec3 shop = mix(WARM, neon, step(0.55, hash(vec2(sc, 2.0 + seed)))) * 1.15;
        col = mix(frame * 0.6, shop * open + refl, glassM);
      }
      if (billboard && base < 0.3 && y > 0.032 && y < 0.34) {
        // Times Square: stacked animated billboards
        vec2 bc = vec2(u / 0.16, (y - 0.032) / 0.1);
        vec2 bf = abs(fract(bc) - 0.5);
        float b = step(bf.x, 0.46) * step(bf.y, 0.44);
        float hb = hash(floor(bc) + seed * 7.0);
        vec3 c1 = hb < 0.3 ? neon : hb < 0.5 ? vec3(1.0, 0.18, 0.55) : hb < 0.7 ? uSignal : hb < 0.85 ? vec3(1.0, 0.7, 0.2) : vec3(0.9, 0.95, 1.0);
        float anim = 0.55 + 0.45 * sin(uTime * (1.0 + hb * 3.0) + fract(bc.x) * 6.0 * step(0.5, hb) + hb * 20.0);
        col = mix(col * 0.3, c1 * (1.2 + anim * 1.2), b);
      }
      if (topTier && ((y > 1.6 && hash(vec2(seed, 4.2)) < 0.6) || landmark) && vSize.y - p.y < (landmark ? 0.14 : 0.075) && kind != 2) {
        // illuminated crowns, each skyline lit in its district's colour
        float stripes = kind == 1 ? step(0.5, fract(u / 0.03)) : 1.0;
        col = mix(col, mix(accent, neon, 0.7) * (1.3 + 0.3 * sin(uTime * 0.7 + seed * 6.28)), 0.75 * stripes);
      }
      if ((glassy || landmark) && base > 0.001) {
        // 3050: LED strips up the corners of the glass towers, a light pulse climbing them
        float strip = 1.0 - smoothstep(0.003, 0.007, cu);
        float climb = smoothstep(0.9, 1.0, fract(y * 0.5 - uTime * 0.35 + seed));
        col += mix(neon, uSignal, landmark ? 0.0 : step(0.7, hash(vec2(seed, 9.1)))) * strip * (landmark ? 1.4 + 3.0 * climb : 0.5 + 2.0 * climb);
      }
      if (bit(vData.w, 64.0) > 0.5 && (landmark || FN.x > 0.5 || FN.z < -0.5) && abs(lc) < faceW * 0.4) {
        // 3050 video wall across the middle of the shaft (the NEXUS landmark wears one on every face)
        float y0 = base + vSize.y * (landmark ? 0.12 : 0.38);
        float y1 = base + vSize.y * (landmark ? 0.86 : 0.62);
        if (y > y0 && y < y1) {
          vec2 suv = vec2(lc / (faceW * 0.8) + 0.5, (y - y0) / (y1 - y0));
          float c = screenPattern(suv, hash(vec2(seed, 5.5)), uTime);
          vec2 se = min(suv, 1.0 - suv);
          float rimS = 1.0 - smoothstep(0.0, 0.015, min(se.x, se.y));
          vec3 hue = mix(neon, mix(uSignal, vec3(1.0, 0.25, 0.6), step(0.5, hash(vec2(seed, 8.0)))), suv.y * 0.6);
          col = vec3(0.004) + hue * (0.1 + c * 1.2 + rimS * 1.2) * (0.85 + 0.15 * sin(y * 900.0));
        }
      }
      if (bit(vData.w, 32.0) > 0.5 && base < 0.001 && (FN.x > 0.5 || FN.z > 0.5)) {
        // vertical neon blade sign near the corner, with a flickering tube
        float lu = lc + faceW * 0.5;
        float top_ = min(0.32, vSize.y * 0.8);
        if (lu > 0.015 && lu < 0.04 && y > 0.05 && y < top_) {
          float letters = step(0.3, fract(y * 38.0)) * step(0.25, hash(vec2(floor(y * 38.0), seed)));
          float flicker = step(0.06, hash(vec2(floor(uTime * 9.0), seed)));
          float rim = 1.0 - smoothstep(0.0, 0.003, min(lu - 0.015, 0.04 - lu));
          col = vec3(0.01) + neon * (letters * 1.8 * flicker + rim * 1.2);
        }
      }
      col *= mix(0.45, 1.0, smoothstep(0.0, 0.25, y)); // ground AO
    }

    // Spotlight: the focused district outshines, the rest of the city dims.
    if (kind == 3) {
      col *= mix(1.0, 0.5, uDim);
    } else {
      float fo = uFocus[district];
      col *= mix(1.0, mix(0.3, 1.3, fo), uDim) * (landmark ? 1.0 + 0.5 * fo : 1.0);
      col += mix(uSignal, neon, 0.55) * signature(district, vWorld, top) * fo * mix(0.35, 1.0, top);
    }
    ${fogChunk}
  }
`;

// ---------- spires + rooftop water tanks ----------
const propVert = /* glsl */ `
  attribute vec2 aProp; // district, seed
  varying vec3 vWorld; varying vec3 vNormal; varying float vY; varying vec2 vProp;
  void main() {
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = wp.xyz; vNormal = normalize(mat3(instanceMatrix) * normal); vY = position.y; vProp = aProp;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const spireFrag = /* glsl */ `
  uniform vec3 uAccent[7];
  ${common}
  varying vec3 vWorld; varying vec3 vNormal; varying float vY; varying vec2 vProp;
  void main() {
    int district = int(vProp.x + 0.5);
    vec3 V = normalize(cameraPosition - vWorld);
    float fres = pow(1.0 - abs(dot(vNormal, V)), 2.0);
    vec3 col = vec3(0.035, 0.035, 0.045) * (0.5 + fres) + vec3(0.08, 0.07, 0.1) * fres;
    // stainless chevrons on the lower spire (Chrysler), lit in the district colour
    col += mix(uAccent[district], uNeon[district], 0.6) * step(0.55, fract(vY * 7.0 - vWorld.x)) * (1.0 - smoothstep(0.3, 0.45, vY)) * 0.8;
    // aviation warning light
    col += vec3(1.0, 0.06, 0.03) * 3.5 * step(0.9, vY) * step(0.45, fract(uTime * 0.6 + vProp.y));
    float fo = uFocus[district];
    col *= mix(1.0, mix(0.3, 1.6, fo), uDim);
    ${fogChunk}
  }
`;

const tankFrag = /* glsl */ `
  ${common}
  varying vec3 vWorld; varying vec3 vNormal; varying float vY; varying vec2 vProp;
  void main() {
    int district = int(vProp.x + 0.5);
    float staves = 0.75 + 0.25 * step(0.5, fract(atan(vNormal.z, vNormal.x) * 3.0));
    float hoops = 1.0 - 0.4 * step(0.82, fract(vY * 4.0));
    vec3 col = vec3(0.06, 0.035, 0.022) * staves * hoops + uCopper * 0.06;
    if (vNormal.y > 0.5) col = vec3(0.03, 0.025, 0.022);
    float fo = uFocus[district];
    col *= mix(1.0, mix(0.3, 1.6, fo), uDim);
    ${fogChunk}
  }
`;

// ---------- 3050 holographic halos around the supertalls (additive) ----------
const haloVert = /* glsl */ `
  attribute vec2 aProp; // district, seed
  varying vec3 vWorld; varying float vAngle; varying vec2 vProp;
  void main() {
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = wp.xyz; vAngle = atan(position.z, position.x) / 6.2832 + 0.5; vProp = aProp;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const haloFrag = /* glsl */ `
  uniform vec3 uAccent[7];
  ${common}
  varying vec3 vWorld; varying float vAngle; varying vec2 vProp;
  void main() {
    int district = int(vProp.x + 0.5);
    // segmented ticker running round the ring
    float seg = step(0.35, fract(vAngle * 48.0)) * (0.35 + 0.65 * step(0.5, fract(vAngle * 3.0 - uTime * 0.15 + vProp.y)));
    vec3 col = mix(uNeon[district], uSignal, 0.3) * seg * 1.4;
    float fogF = 1.0 - exp(-pow(length(vWorld - cameraPosition) * uFogDensity, 2.0));
    float fo = uFocus[district];
    col *= (1.0 - fogF) * mix(1.0, mix(0.3, 1.4, fo), uDim);
    ${safeChunk}
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// ---------- searchlight beams from the landmark towers (additive, swaying) ----------
const beamVert = /* glsl */ `
  attribute vec2 aProp; // district, seed
  uniform float uTime;
  varying vec3 vWorld; varying vec3 vNormal; varying float vY; varying vec2 vProp;
  void main() {
    vec3 p = position;
    float sway = sin(uTime * 0.25 + aProp.y * 6.28) * 0.35;
    p.x += p.y * sway; p.z += p.y * cos(uTime * 0.19 + aProp.y * 3.1) * 0.2;
    vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
    vWorld = wp.xyz; vNormal = normalize(mat3(instanceMatrix) * normal); vY = position.y; vProp = aProp;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const beamFrag = /* glsl */ `
  ${common}
  varying vec3 vWorld; varying vec3 vNormal; varying float vY; varying vec2 vProp;
  void main() {
    int district = int(vProp.x + 0.5);
    vec3 V = normalize(cameraPosition - vWorld);
    float core_ = pow(abs(dot(normalize(vNormal), V)), 2.0); // brightest through the middle of the shaft
    float fall = pow(1.0 - vY, 2.2);
    vec3 col = mix(uNeon[district], vec3(1.0), 0.25) * core_ * fall * 0.35;
    float fo = uFocus[district];
    col *= mix(1.0, mix(0.12, 1.5, fo), uDim) * smoothstep(0.55, 0.95, uLift);
    col *= smoothstep(4.0, 10.0, length(vWorld - cameraPosition)); // no smear when the camera is inside a beam
    ${safeChunk}
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// ---------- rooftop holo-screens: charts, tickers and waveforms in the district colour ----------
const screenVert = /* glsl */ `
  attribute vec2 aProp; // district, seed
  varying vec3 vWorld; varying vec2 vUv; varying vec2 vProp;
  void main() {
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = wp.xyz; vUv = uv; vProp = aProp;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const screenFrag = /* glsl */ `
  ${common}
  varying vec3 vWorld; varying vec2 vUv; varying vec2 vProp;
  void main() {
    int district = int(vProp.x + 0.5);
    vec3 neon = uNeon[district];
    float t = uTime;
    vec2 uv = vUv;
    float c = screenPattern(uv, hash(vec2(vProp.y, 1.3)), t);
    vec2 e = min(uv, 1.0 - uv);
    float frame = 1.0 - smoothstep(0.0, 0.03, min(e.x, e.y));
    float scan = 0.8 + 0.2 * sin(uv.y * 160.0 - t * 6.0);
    vec3 col = neon * (0.07 + c * 1.3 * scan + frame * 1.6);
    col *= step(0.04, hash(vec2(floor(t * 7.0), vProp.y))); // the odd glitch frame
    float fogF = 1.0 - exp(-pow(length(vWorld - cameraPosition) * uFogDensity, 2.0));
    float fo = uFocus[district];
    col *= (1.0 - fogF) * mix(1.0, mix(0.3, 1.5, fo), uDim);
    ${safeChunk}
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// ---------- landmark ornaments: orbs, arc reactor, satellite dish, shield dome, landing deck ----------
// One program, TYPE picks the look: 0 orb · 1 reactor · 2 dish · 3 dome · 4 deck.
const featureVert = /* glsl */ `
  attribute vec2 aProp; // district, seed
  varying vec3 vWorld; varying vec3 vN; varying vec3 vLocal; varying vec2 vProp;
  void main() {
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = wp.xyz; vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vLocal = position; vProp = aProp;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const featureFrag = /* glsl */ `
  ${common}
  varying vec3 vWorld; varying vec3 vN; varying vec3 vLocal; varying vec2 vProp;
  void main() {
    int district = int(vProp.x + 0.5);
    vec3 neon = uNeon[district];
    vec3 V = normalize(cameraPosition - vWorld);
    float fres = pow(1.0 - abs(dot(vN, V)), 2.0);
    float t = uTime;
    vec3 col;
    #if TYPE == 0
      // neuron: a glowing node that fires now and then
      float fire = smoothstep(0.85, 1.0, fract(t * 0.6 + vProp.y * 7.0));
      col = mix(neon, vec3(1.0), fire * 0.6) * (0.9 + 2.5 * fire + fres);
    #elif TYPE == 1
      // arc reactor: white-hot core, segmented coil ring turning slowly, thin outer rim
      float r = length(vLocal.xy);
      float a = atan(vLocal.y, vLocal.x) / 6.2832;
      float core_ = 1.0 - smoothstep(0.2, 0.28, r);
      float coil = step(0.5, r) * step(r, 0.8) * step(0.3, fract(a * 10.0 + t * 0.15));
      float rim = smoothstep(0.88, 0.92, r) * (1.0 - smoothstep(0.96, 1.0, r));
      float pulse = 0.8 + 0.2 * sin(t * 3.0);
      col = vec3(0.75, 0.95, 1.0) * core_ * 5.0 * pulse + mix(uSignal, vec3(1.0), 0.3) * (coil * 2.0 + rim * 1.6) * pulse;
    #elif TYPE == 2
      // satellite dish: brushed metal bowl with panel seams, district-lit rim and a blinking feed
      float seams = step(0.94, fract(atan(vLocal.z, vLocal.x) / 6.2832 * 16.0)) + step(0.92, fract(vLocal.y * 9.0));
      col = vec3(0.07, 0.075, 0.085) * (0.5 + fres) + vec3(0.02) * seams + uCopper * 0.05;
      col += neon * 1.6 * smoothstep(0.43, 0.46, vLocal.y);
      col += vec3(1.0, 0.1, 0.05) * 3.0 * step(length(vLocal.xz), 0.08) * step(0.5, fract(t * 0.7));
    #elif TYPE == 3
      // shield dome: hex-ish lattice, scan band climbing it, bright at the silhouette
      vec2 g = abs(fract(vec2(atan(vLocal.z, vLocal.x) * 3.82, vLocal.y * 9.0 + 0.5 * step(0.5, fract(atan(vLocal.z, vLocal.x) * 1.91)))) - 0.5);
      float lat = 1.0 - smoothstep(0.4, 0.48, max(g.x, g.y));
      float band = smoothstep(0.9, 1.0, fract(vLocal.y * 1.5 - t * 0.3));
      col = neon * (0.04 + lat * 0.35 + fres * 0.5 + band * 0.9);
    #else
      // landing deck: dark plate, neon rim, ring of landing lights chasing round
      float r = length(vLocal.xz);
      col = vec3(0.03, 0.03, 0.035);
      if (vN.y > 0.5) {
        col += neon * (1.0 - smoothstep(0.0, 0.02, abs(r - 0.92))) * 1.6;
        float a = atan(vLocal.z, vLocal.x) / 6.2832;
        col += vec3(1.0, 0.9, 0.7) * step(0.8, fract(a * 24.0 - t)) * (1.0 - smoothstep(0.0, 0.03, abs(r - 0.7))) * 2.0;
      } else col += neon * 1.2;
    #endif
    float fo = uFocus[district];
    col *= mix(1.0, mix(0.35, 1.6, fo), uDim);
    #if TYPE == 0 || TYPE == 1 || TYPE == 3
      float fogF = 1.0 - exp(-pow(length(vWorld - cameraPosition) * uFogDensity, 2.0));
      col *= 1.0 - fogF;
      ${safeChunk}
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    #else
      ${fogChunk}
    #endif
  }
`;

const FEATURE_TYPES = ["orb", "reactor", "dish", "dome", "deck"] as const;
const featureGeometry = (type: (typeof FEATURE_TYPES)[number]) => {
  switch (type) {
    case "orb":
      return new THREE.IcosahedronGeometry(1, 2);
    case "reactor":
      return new THREE.CircleGeometry(1, 48);
    case "dish": // a shallow bowl opening upward, rim at y ≈ 0.46
      return new THREE.SphereGeometry(1, 32, 8, 0, Math.PI * 2, 0, Math.PI * 0.32).rotateX(Math.PI).translate(0, 1, 0);
    case "dome":
      return new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    default:
      return new THREE.CylinderGeometry(1, 1, 0.06, 40).translate(0, 0.03, 0);
  }
};

// ---------- maglev guideways: concrete beam, guide lights, and trains gliding along ----------
const railFrag = /* glsl */ `
  ${common}
  varying vec3 vWorld; varying vec3 vTrace; varying float vAlong; varying float vAcross;
  varying vec3 vN; varying float vUp;
  void main() {
    vec3 col = vec3(0.028, 0.027, 0.03) * (0.6 + 0.4 * abs(vN.y));
    // guide lights along both edges of the deck
    float edgeL = smoothstep(0.38, 0.47, abs(vAcross)) * step(0.5, vN.y);
    col += uSignal * edgeL * 0.6 * (0.6 + 0.4 * step(0.5, fract(vAlong * 6.0 - uTime * 2.0)));
    col += uCopper * 0.5 * step(vN.y, -0.5); // lit underside
    // trains: a few per line, lit windows along the sides, a bright nose and tail
    float spacing = 3.6;
    float speed = 1.5;
    float sAlong = vAlong - uTime * speed * (hash(vec2(vTrace.z, 2.0)) > 0.5 ? 1.0 : -1.0) + vTrace.z * 17.0;
    float k = fract(sAlong / spacing) * spacing; // 0..spacing
    float train = step(k, 0.9);
    if (train > 0.5) {
      col = vec3(0.07, 0.075, 0.085) * (0.5 + 0.5 * abs(vN.y));
      float side = 1.0 - step(0.5, abs(vN.y));
      float win = step(0.3, fract(k * 22.0)) * step(0.35, vUp) * step(vUp, 0.8) * side;
      col += mix(vec3(0.72, 0.86, 1.0), uSignal, 0.3) * win * 1.4;
      col += vec3(1.0, 0.95, 0.85) * 3.0 * step(0.86, k); // headlight nose
      col += vec3(1.0, 0.1, 0.05) * 2.0 * step(k, 0.03);
    }
    col *= mix(1.0, 0.6, uDim);
    ${fogChunk}
  }
`;

const railVert = /* glsl */ `
  attribute vec3 aTrace; // level, length, phase
  varying vec3 vWorld; varying vec3 vTrace; varying float vAlong; varying float vAcross; varying vec3 vN; varying float vUp;
  void main() {
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = wp.xyz; vTrace = aTrace; vAlong = (position.x + 0.5) * aTrace.y; vAcross = position.z;
    vN = normal; vUp = position.y;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

// ---------- drone swarms: blinking points circling the skylines ----------
const droneVert = /* glsl */ `
  attribute vec4 aOrbit; // radius, height, speed, phase
  attribute float aDistrict;
  uniform float uTime; uniform float uScale;
  varying vec3 vWorld; varying float vBlink; varying float vDistrict;
  void main() {
    float a = aOrbit.w + uTime * aOrbit.z;
    vec3 p = position + vec3(cos(a) * aOrbit.x, aOrbit.y + sin(uTime * 0.9 + aOrbit.w * 3.0) * 0.08, sin(a) * aOrbit.x);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vWorld = (modelMatrix * vec4(p, 1.0)).xyz;
    vBlink = step(0.75, fract(uTime * 0.8 + aOrbit.w));
    vDistrict = aDistrict;
    gl_PointSize = clamp(uScale / -mv.z, 1.5, 5.0);
    gl_Position = projectionMatrix * mv;
  }
`;

const droneFrag = /* glsl */ `
  ${common}
  varying vec3 vWorld; varying float vBlink; varying float vDistrict;
  void main() {
    int district = int(vDistrict + 0.5);
    float d = length(gl_PointCoord - 0.5);
    float dot_ = 1.0 - smoothstep(0.2, 0.5, d);
    vec3 col = mix(uNeon[district], vec3(1.0, 0.15, 0.08), vBlink) * dot_ * (1.0 + vBlink * 1.5);
    float fogF = 1.0 - exp(-pow(length(vWorld - cameraPosition) * uFogDensity, 2.0));
    float fo = uFocus[district];
    col *= (1.0 - fogF) * mix(1.0, mix(0.3, 1.5, fo), uDim) * smoothstep(0.55, 0.95, uLift);
    ${safeChunk}
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// ---------- 3050 flying traffic: additive light streams above the avenues ----------
const laneVert = /* glsl */ `
  attribute float aPhase;
  varying vec3 vWorld; varying float vAlong; varying float vAcross; varying float vPhase;
  void main() {
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = wp.xyz; vAlong = (position.x + 0.5) * length(instanceMatrix[0].xyz); vAcross = position.z; vPhase = aPhase;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const laneFrag = /* glsl */ `
  ${common}
  varying vec3 vWorld; varying float vAlong; varying float vAcross; varying float vPhase;
  void main() {
    float side = vAcross > 0.0 ? 1.0 : -1.0;
    float d = fract((side * vAlong - uTime * 2.4) / 1.6 + vPhase + side * 0.37);
    float comet = pow(d, 40.0) * smoothstep(1.0, 0.985, d);
    vec3 car = side > 0.0 ? uSignal : vec3(1.0, 0.55, 0.85);
    vec3 col = car * comet * 2.4;
    float fogF = 1.0 - exp(-pow(length(vWorld - cameraPosition) * uFogDensity, 2.0));
    col *= (1.0 - fogF) * mix(1.0, 0.6, uDim);
    ${safeChunk}
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// ---------- streets: asphalt, copper trace down the middle, long-exposure car trails, streetlights ----------
const traceVert = /* glsl */ `
  attribute vec3 aTrace; // level, length, phase
  varying vec3 vWorld; varying vec3 vTrace; varying float vAlong; varying float vAcross;
  void main() {
    vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = wp.xyz; vTrace = aTrace; vAlong = (position.x + 0.5) * aTrace.y; vAcross = position.z;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const traceFrag = /* glsl */ `
  ${common}
  varying vec3 vWorld; varying vec3 vTrace; varying float vAlong; varying float vAcross;
  void main() {
    bool bus = vTrace.x < 0.5;
    bool ave = vTrace.x < 1.5;
    float a = abs(vAcross);
    vec3 col = vec3(0.016, 0.015, 0.019);
    // the chip underneath: a copper trace runs down every street, with cyan data pulses on the buses
    float center = 1.0 - smoothstep(0.04, 0.09, a);
    col += uCopper * center * (bus ? 0.8 : 0.3);
    float dir = hash(vec2(vTrace.z, 7.7)) > 0.5 ? 1.0 : -1.0;
    float dd = fract((dir * vAlong - uTime * 3.2) / 7.0 + vTrace.z);
    col += uSignal * pow(dd, 10.0) * smoothstep(1.0, 0.985, dd) * center * (bus ? 4.0 : 0.0);
    // traffic: headlights one way, tail-lights the other
    float side = vAcross > 0.0 ? 1.0 : -1.0;
    float lane = smoothstep(0.12, 0.2, a) * (1.0 - smoothstep(0.36, 0.44, a));
    float spacing = bus ? 0.9 : ave ? 0.7 : 1.3;
    float busy = ave ? 1.0 : step(0.35, hash(vec2(vTrace.z, 3.1 + side)));
    float d = fract((side * vAlong - uTime * (bus ? 1.6 : 1.0)) / spacing + vTrace.z * 3.0 + side * 0.31);
    float trail = pow(d, 6.0) * smoothstep(1.0, 0.96, d);
    vec3 car = side > 0.0 ? vec3(1.0, 0.86, 0.66) : vec3(1.0, 0.07, 0.03);
    col += car * trail * lane * busy * (bus ? 2.2 : 1.5);
    // wet asphalt picks up the district's neon; zebra crossings at every intersection
    vec3 tint = uCopper;
    for (int i = 0; i < 7; i++) {
      vec2 q = abs(vWorld.xz - uDist[i].xy) - uDist[i].zw * 0.5;
      if (max(q.x, q.y) < 0.0) tint = uNeon[i];
    }
    float wet = 0.5 + 0.5 * sin(vAlong * 13.0 + vTrace.z * 40.0) * sin(vAlong * 3.1 + 1.7);
    col += tint * wet * (bus ? 0.04 : 0.07) * (1.0 - center);
    float endD = min(vAlong, vTrace.y - vAlong);
    if (!bus && endD < 0.03) col = mix(col, vec3(0.07), step(0.5, fract(vAcross * 9.0)) * step(0.008, endD));
    // sodium streetlights along the kerbs
    float lamp = step(fract(vAlong / 0.16 + vTrace.z), 0.12) * smoothstep(0.42, 0.48, a);
    col += uCopper * lamp * 1.4;
    col *= mix(1.0, 0.55, uDim);
    ${fogChunk}
  }
`;

// ---------- ground: sidewalks on the island, rivers around it, the die beyond ----------
const groundVert = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const groundFrag = /* glsl */ `
  uniform float uCoreHalf;
  ${common}
  varying vec3 vWorld;
  void main() {
    vec2 p = vWorld.xz;
    float edge = max(abs(p.x), abs(p.y)) - uHalf; // <0 inside the die
    float coreEdge = max(abs(p.x), abs(p.y)) - uCoreHalf;
    float inside = step(edge, 0.0);
    vec3 col = mix(uFog * 1.4, uGround, inside);
    col += uCopper * exp(-max(edge, 0.0) * 0.9) * 0.08 * (1.0 - inside); // light spill off the die
    if (coreEdge < 0.0) {
      // sidewalks and plazas, warm under the streetlights
      col = vec3(0.03, 0.028, 0.03) + uCopper * 0.04;
    } else if (edge < -0.4) {
      // the rivers: black water with the city's lights glinting on it
      vec3 V = normalize(cameraPosition - vWorld);
      float fres = pow(1.0 - V.y, 4.0);
      col = vec3(0.004, 0.006, 0.012) + vec3(0.03, 0.025, 0.05) * fres;
      float near = exp(-coreEdge * 1.4);
      float glint = step(0.93, hash(floor(p * vec2(30.0, 30.0)) + floor(uTime * 2.0 + hash(floor(p * 30.0)) * 4.0)));
      col += mix(uCopper, uSignal, step(0.7, hash(floor(p * 30.0) + 1.0))) * glint * near * 0.9;
      col += uCopper * near * 0.05;
    }
    col *= mix(1.0, 0.6, uDim);
    for (int i = 0; i < 7; i++) {
      vec2 q = abs(p - uDist[i].xy) - uDist[i].zw * 0.5; // >0 outside the district rect
      float d = max(q.x, q.y);
      if (d > 0.4) continue;
      // District boundary etched into the floor, with brighter corner brackets (chip floorplan style).
      float line = 1.0 - smoothstep(0.012, 0.03, abs(d - 0.11));
      float bracket = line * step(-0.9, min(q.x, q.y));
      float f = uFocus[i];
      if (d < 0.0 && coreEdge < 0.0) col += uNeon[i] * 0.012;
      vec3 ink = mix(uCopper, uSignal, f);
      col += ink * (line * mix(0.35, 0.9, f) + bracket * mix(1.4, 3.0, f));
      if (f > 0.01) col += mix(uSignal, uNeon[i], 0.55) * signature(i, vWorld, 0.0) * f * 0.7;
    }
    ${fogChunk}
  }
`;

const box = () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const lin = (hex: string) => new THREE.Color(hex);

type Props = { plan: Floorplan; palette: Palette; onEnter?: (district: number) => void };

export default function Die({ plan, palette, onEnter }: Props) {
  const partsRef = useRef<THREE.InstancedMesh>(null);
  const roundRef = useRef<THREE.InstancedMesh>(null);
  const twistRef = useRef<THREE.InstancedMesh>(null);
  const railsRef = useRef<THREE.InstancedMesh>(null);
  const featureRefs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const tracesRef = useRef<THREE.InstancedMesh>(null);
  const spiresRef = useRef<THREE.InstancedMesh>(null);
  const tanksRef = useRef<THREE.InstancedMesh>(null);
  const lanesRef = useRef<THREE.InstancedMesh>(null);
  const halosRef = useRef<THREE.InstancedMesh>(null);
  const beamsRef = useRef<THREE.InstancedMesh>(null);
  const screensRef = useRef<THREE.InstancedMesh>(null);
  // Parts split by shape: boxes (+ bond pads), round towers, twisting towers. Indices map instances back to parts.
  const byShape = useMemo(() => {
    const out: number[][] = [[], [], []];
    plan.parts.forEach((p, i) => out[p.shape].push(i));
    return out;
  }, [plan]);
  const partCount = byShape[0].length + plan.pads.length;

  const materials = useMemo(() => {
    const shared = {
      uFog: { value: lin(palette.wafer) },
      uFogDensity: { value: FOG_DENSITY },
      uTime,
      uFocus,
      uDim,
      uLift,
      uHaze: { value: lin(palette.haze) },
      uHalf: { value: plan.size / 2 },
      uNeon: { value: palette.neon.map(lin) },
      uDist: { value: plan.districts.map((r) => new THREE.Vector4(r.x + r.w / 2, r.z + r.d / 2, r.w, r.d)) },
      uCopper: { value: lin(palette.copper) },
      uSignal: { value: lin(palette.signal) },
      uBody: { value: lin(palette.body) },
      uGround: { value: lin(palette.ground) },
    };
    const accents = { uAccent: { value: palette.accents.map(lin) } };
    const shader = (vertexShader: string, fragmentShader: string, extra = {}) =>
      new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, ...extra } });
    const glow = (m: THREE.ShaderMaterial) => {
      m.transparent = true;
      m.depthWrite = false;
      m.blending = THREE.AdditiveBlending;
      return m;
    };
    const lanes = glow(shader(laneVert, laneFrag));
    const halos = glow(shader(haloVert, haloFrag, accents));
    halos.side = THREE.DoubleSide;
    const beams = glow(shader(beamVert, beamFrag));
    beams.side = THREE.DoubleSide;
    const screens = glow(shader(screenVert, screenFrag));
    screens.side = THREE.DoubleSide;
    const blocks = (defines: Record<string, string> = {}) => {
      const m = shader(blockVert, blockFrag, accents);
      m.defines = defines;
      return m;
    };
    const drones = glow(shader(droneVert, droneFrag, { uScale: { value: 70 } }));
    const features = FEATURE_TYPES.map((_, type) => {
      const m = shader(featureVert, featureFrag);
      m.defines = { TYPE: type };
      m.side = THREE.DoubleSide;
      return type === 0 || type === 1 || type === 3 ? glow(m) : m;
    });
    return {
      parts: blocks(),
      round: blocks({ ROUND: "" }),
      twist: blocks({ TWIST: "" }),
      rails: shader(railVert, railFrag),
      drones,
      features,
      traces: shader(traceVert, traceFrag),
      spires: shader(propVert, spireFrag, accents),
      tanks: shader(propVert, tankFrag),
      lanes,
      halos,
      beams,
      screens,
      ground: shader(groundVert, groundFrag, { uCoreHalf: { value: plan.core.w / 2 } }),
    };
  }, [palette, plan]);

  const geometries = useMemo(() => {
    const partData = (idx: number[], extra = 0) => {
      const data = new Float32Array((idx.length + extra) * 4);
      idx.forEach((pi, i) => {
        const b = plan.parts[pi];
        data.set([b.kind, b.district, b.seed, b.flags], i * 4);
      });
      return data;
    };
    const parts = box();
    const data = partData(byShape[0], plan.pads.length);
    plan.pads.forEach((_, i) => data.set([3, 0, i * 0.37, 0], (byShape[0].length + i) * 4));
    parts.setAttribute("aData", new THREE.InstancedBufferAttribute(data, 4));
    const round = new THREE.CylinderGeometry(0.5, 0.5, 1, 28, 1).translate(0, 0.5, 0);
    round.setAttribute("aData", new THREE.InstancedBufferAttribute(partData(byShape[1]), 4));
    const twist = new THREE.BoxGeometry(1, 1, 1, 1, 24, 1).translate(0, 0.5, 0);
    twist.setAttribute("aData", new THREE.InstancedBufferAttribute(partData(byShape[2]), 4));

    const rails = box();
    rails.setAttribute(
      "aTrace",
      new THREE.InstancedBufferAttribute(
        new Float32Array(plan.rails.flatMap((r, i) => [0, Math.hypot(r.x2 - r.x1, r.z2 - r.z1), (i * 0.618) % 1])),
        3,
      ),
    );
    const drones = new THREE.BufferGeometry();
    drones.setAttribute("position", new THREE.BufferAttribute(new Float32Array(plan.drones.flatMap((d) => [d.x, 0, d.z])), 3));
    drones.setAttribute("aOrbit", new THREE.BufferAttribute(new Float32Array(plan.drones.flatMap((d) => [d.r, d.y, d.speed, d.phase])), 4));
    drones.setAttribute("aDistrict", new THREE.BufferAttribute(new Float32Array(plan.drones.map((d) => d.district)), 1));

    const traces = box();
    const tdata = new Float32Array(plan.traces.length * 3);
    plan.traces.forEach((t, i) => {
      const len = Math.hypot(t.x2 - t.x1, t.z2 - t.z1);
      tdata.set([t.level, len, (i * 0.618) % 1], i * 3);
    });
    traces.setAttribute("aTrace", new THREE.InstancedBufferAttribute(tdata, 3));

    const spires = new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0);
    spires.setAttribute(
      "aProp",
      new THREE.InstancedBufferAttribute(new Float32Array(plan.spires.flatMap((s) => [s.district, s.seed])), 2),
    );
    const tanks = new THREE.CylinderGeometry(0.85, 1, 1, 8).translate(0, 0.5, 0);
    tanks.setAttribute(
      "aProp",
      new THREE.InstancedBufferAttribute(new Float32Array(plan.tanks.flatMap((t, i) => [t.district, i * 0.37])), 2),
    );
    const lanes = box();
    lanes.setAttribute(
      "aPhase",
      new THREE.InstancedBufferAttribute(new Float32Array(plan.lanes.map((_, i) => (i * 0.618) % 1)), 1),
    );
    const halos = new THREE.TorusGeometry(1, 0.012, 3, 48).rotateX(Math.PI / 2);
    halos.setAttribute(
      "aProp",
      new THREE.InstancedBufferAttribute(new Float32Array(plan.halos.flatMap((h) => [h.district, h.seed])), 2),
    );
    const beams = new THREE.CylinderGeometry(1, 0.06, 1, 16, 1, true).translate(0, 0.5, 0);
    beams.setAttribute(
      "aProp",
      new THREE.InstancedBufferAttribute(new Float32Array(plan.beams.flatMap((b) => [b.district, b.seed])), 2),
    );
    const screens = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    screens.setAttribute(
      "aProp",
      new THREE.InstancedBufferAttribute(new Float32Array(plan.screens.flatMap((x) => [x.district, x.seed])), 2),
    );
    const featureList = FEATURE_TYPES.map((type) => plan.features.filter((f) => f.type === type));
    const features = FEATURE_TYPES.map((type, i) => {
      const g = featureGeometry(type);
      g.setAttribute(
        "aProp",
        new THREE.InstancedBufferAttribute(new Float32Array(featureList[i].flatMap((f, k) => [f.district, k * 0.37])), 2),
      );
      return g;
    });
    return { featureList, features, parts, round, twist, rails, drones, traces, spires, tanks, lanes, halos, beams, screens };
  }, [plan, byShape]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const pos = new THREE.Vector3();
    const flat = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    // Any segment: a unit box stretched along x, turned to face (dx, dz).
    const segment = (x1: number, z1: number, x2: number, z2: number, y: number, thick: number, width: number) => {
      q.setFromAxisAngle(up, Math.atan2(-(z2 - z1), x2 - x1));
      return m.compose(pos.set((x1 + x2) / 2, y, (z1 + z2) / 2), q, s.set(Math.hypot(x2 - x1, z2 - z1), thick, width));
    };

    const meshes = [partsRef.current!, roundRef.current!, twistRef.current!];
    byShape.forEach((idx, shape) => {
      const mesh = meshes[shape];
      idx.forEach((pi, i) => {
        const b = plan.parts[pi];
        mesh.setMatrixAt(i, m.compose(pos.set(b.x + b.w / 2, b.y, b.z + b.d / 2), flat, s.set(b.w, b.h, b.d)));
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
    const parts = meshes[0];
    plan.pads.forEach((p, i) => {
      m.compose(pos.set(p.x, 0, p.z), flat, s.set(p.size, 0.05, p.size));
      parts.setMatrixAt(byShape[0].length + i, m);
    });
    parts.instanceMatrix.needsUpdate = true;

    const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.55);
    geometries.featureList.forEach((list, type) => {
      const mesh = featureRefs.current[type];
      if (!mesh) return;
      list.forEach((f, i) => mesh.setMatrixAt(i, m.compose(pos.set(f.x, f.y, f.z), type === 2 ? tilt : flat, s.setScalar(f.r))));
      mesh.instanceMatrix.needsUpdate = true;
    });

    const rails = railsRef.current!;
    plan.rails.forEach((r, i) => rails.setMatrixAt(i, segment(r.x1, r.z1, r.x2, r.z2, r.y, 0.05, 0.075)));
    rails.instanceMatrix.needsUpdate = true;

    const traces = tracesRef.current!;
    plan.traces.forEach((t, i) => traces.setMatrixAt(i, segment(t.x1, t.z1, t.x2, t.z2, 0.004 + (2 - t.level) * 0.002, 0.012, t.width)));
    traces.instanceMatrix.needsUpdate = true;

    const spires = spiresRef.current!;
    plan.spires.forEach((sp, i) => spires.setMatrixAt(i, m.compose(pos.set(sp.x, sp.y, sp.z), flat, s.set(sp.r, sp.h, sp.r))));
    spires.instanceMatrix.needsUpdate = true;

    const tanks = tanksRef.current!;
    plan.tanks.forEach((t, i) => tanks.setMatrixAt(i, m.compose(pos.set(t.x, t.y + t.r * 0.5, t.z), flat, s.set(t.r, t.h, t.r))));
    tanks.instanceMatrix.needsUpdate = true;

    const lanes = lanesRef.current!;
    plan.lanes.forEach((l, i) => lanes.setMatrixAt(i, segment(l.x1, l.z1, l.x2, l.z2, l.y, 0.008, 0.035)));
    lanes.instanceMatrix.needsUpdate = true;

    const halos = halosRef.current!;
    plan.halos.forEach((h, i) => halos.setMatrixAt(i, m.compose(pos.set(h.x, h.y, h.z), flat, s.set(h.r, h.r, h.r))));
    halos.instanceMatrix.needsUpdate = true;

    const beams = beamsRef.current!;
    plan.beams.forEach((b, i) => beams.setMatrixAt(i, m.compose(pos.set(b.x, b.y, b.z), flat, s.set(0.45, 9, 0.45))));
    beams.instanceMatrix.needsUpdate = true;

    const screens = screensRef.current!;
    plan.screens.forEach((x, i) => {
      q.setFromAxisAngle(up, x.angle);
      screens.setMatrixAt(i, m.compose(pos.set(x.x, x.y, x.z), q, s.set(x.w, x.h, 1)));
    });
    screens.instanceMatrix.needsUpdate = true;
  }, [plan, byShape, geometries]);

  useFrame((_, dt) => {
    if (!STILL) uTime.value = (uTime.value + dt) % 1000;
    uLift.value = rigState.lift;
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
      Object.values(materials).flat().forEach((m) => m.dispose());
      Object.values(geometries)
        .flat()
        .forEach((g) => g instanceof THREE.BufferGeometry && g.dispose());
    },
    [materials, geometries],
  );

  // Buildings are hotspots: clicking a district enters it.
  const districtOf = (e: ThreeEvent<PointerEvent | MouseEvent>, shape: number) => {
    const pi = e.instanceId === undefined ? undefined : byShape[shape][e.instanceId];
    return pi === undefined || plan.parts[pi].kind === 9 ? -1 : plan.parts[pi].district;
  };
  const hotspot = (shape: number) => ({
    onClick: (e: ThreeEvent<MouseEvent>) => {
      const d = districtOf(e, shape);
      if (d >= 0 && onEnter) {
        e.stopPropagation();
        onEnter(d);
      }
    },
    onPointerMove: (e: ThreeEvent<PointerEvent>) => {
      document.body.style.cursor = onEnter && districtOf(e, shape) >= 0 ? "pointer" : "";
    },
    onPointerOut: () => (document.body.style.cursor = ""),
  });

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} material={materials.ground}>
        <planeGeometry args={[plan.size * 4, plan.size * 4]} />
      </mesh>
      <instancedMesh ref={tracesRef} args={[geometries.traces, materials.traces, plan.traces.length]} frustumCulled={false} />
      <instancedMesh ref={spiresRef} args={[geometries.spires, materials.spires, plan.spires.length]} frustumCulled={false} />
      <instancedMesh ref={tanksRef} args={[geometries.tanks, materials.tanks, plan.tanks.length]} frustumCulled={false} />
      <instancedMesh
        ref={partsRef}
        args={[geometries.parts, materials.parts, partCount]}
        frustumCulled={false}
        {...hotspot(0)}
      />
      <instancedMesh ref={roundRef} args={[geometries.round, materials.round, byShape[1].length]} frustumCulled={false} {...hotspot(1)} />
      <instancedMesh ref={twistRef} args={[geometries.twist, materials.twist, byShape[2].length]} frustumCulled={false} {...hotspot(2)} />
      <instancedMesh ref={railsRef} args={[geometries.rails, materials.rails, plan.rails.length]} frustumCulled={false} />
      {FEATURE_TYPES.map((type, i) => (
        <instancedMesh
          key={type}
          ref={(el) => {
            featureRefs.current[i] = el;
          }}
          args={[geometries.features[i], materials.features[i], geometries.featureList[i].length]}
          frustumCulled={false}
          renderOrder={i === 0 || i === 1 || i === 3 ? 2 : 0}
        />
      ))}
      <points geometry={geometries.drones} material={materials.drones} frustumCulled={false} renderOrder={2} />
      <instancedMesh ref={halosRef} args={[geometries.halos, materials.halos, plan.halos.length]} frustumCulled={false} renderOrder={2} />
      <instancedMesh ref={screensRef} args={[geometries.screens, materials.screens, plan.screens.length]} frustumCulled={false} renderOrder={2} />
      <instancedMesh ref={beamsRef} args={[geometries.beams, materials.beams, plan.beams.length]} frustumCulled={false} renderOrder={3} />
      <instancedMesh ref={lanesRef} args={[geometries.lanes, materials.lanes, plan.lanes.length]} frustumCulled={false} renderOrder={2} />
    </group>
  );
}
