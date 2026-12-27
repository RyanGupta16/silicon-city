"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { pace } from "./pace";
import { isWide, rigState } from "./stations";

// The lens. The grade runs at the end of every material; what's left for after the picture is drawn is what a real
// camera adds: focus, the soft shade where things touch, and a little glow round the lights. All of it is worked out at
// half size or less, and in as few passes as it takes: changing pass costs a laptop more than the arithmetic does.

// ---- Grade. It takes the place of three's tone mapping. Darks pass through untouched, so the picture's charcoal is
// exactly the page's; highlights roll off and lose colour as film does. A soft vignette, and just enough grain to keep
// dark gradients from banding. Behind the copy bright windows are held down, so the city stays visible there without
// competing with the words.
const GRADE = /* glsl */ `
  uniform vec4 uGrade; // width and height of the picture, how far the light behind the copy is held down, exposure
  vec3 CustomToneMapping(vec3 c) {
    c *= uGrade.w;
    c = max(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.06), 0.0);
    c *= mix(1.0, 1.24, smoothstep(0.03, 0.35, max(c.r, max(c.g, c.b)))); // open the lights, leave the darks
    float peak = max(c.r, max(c.g, c.b));
    const float start = 0.5;
    const float d = 1.0 - start;
    if (peak > start) {
      float top = 1.0 - d * d / (peak + d - start);
      c *= top / peak;
      c = mix(c, vec3(top), 1.0 - 1.0 / (0.16 * (peak - top) + 1.0));
    }
    vec2 uv = gl_FragCoord.xy / uGrade.xy;
    float side = uGrade.x > uGrade.y ? 1.0 - smoothstep(0.3, 0.56, uv.x) : 1.0 - smoothstep(0.3, 0.6, uv.y);
    c /= 1.0 + side * uGrade.z * max(c.r, max(c.g, c.b)) * 7.0;
    vec2 q = uv - 0.5;
    c *= 1.0 - 0.4 * smoothstep(0.34, 0.95, length(q * vec2(1.0, 0.86)));
    float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
    return max(c + c * n * 0.03 + n * 0.0006, 0.0);
  }
`;
// A plain array, because three hands those to every material by reference.
const size = new Float32Array([1, 1, 1, 1]);
export const uGrade = { value: size };

THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/, GRADE);
for (const id of ["basic", "standard", "physical"] as const) {
  const lib = THREE.ShaderLib[id];
  lib.uniforms.uGrade = uGrade;
  // haze first, then the grade over everything: three does it the other way round
  lib.fragmentShader = lib.fragmentShader.replace(/(#include <tonemapping_fragment>\s*#include <colorspace_fragment>)\s*(#include <fog_fragment>)/, "$2\n$1");
}

const VERTEX = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// What the camera knows: the depth of every point, and from it where the point is.
const DEPTH = /* glsl */ `
  uniform sampler2D uDepth; uniform vec4 uLens; uniform vec4 uProject;
  // uLens: near, far, distance in focus, strength of the blur. Distances are positive, away from the camera.
  float reach(vec2 uv) { return uLens.x * uLens.y / (uLens.y - (uLens.y - uLens.x) * texture2D(uDepth, uv).x); }
  vec3 point(vec2 uv) { float z = reach(uv); return vec3((uv * 2.0 - 1.0 + uProject.zw) * z / uProject.xy, z); }
  // how far out of focus something is, -1 to 1; negative in front of the focus
  float soft(float z) { return clamp(uLens.w * (1.0 - uLens.z / z), -1.0, 1.0); }
`;
const pass = (body: string, uniforms: Record<string, THREE.IUniform> = {}, more: THREE.ShaderMaterialParameters = {}) =>
  new THREE.ShaderMaterial({
    uniforms: { uFrom: { value: null }, uStep: { value: new THREE.Vector2() }, ...uniforms },
    vertexShader: VERTEX,
    fragmentShader: `uniform sampler2D uFrom; uniform vec2 uStep; varying vec2 vUv;\n#define at(x, y) texture2D(uFrom, vUv + vec2(x, y) * uStep)\n${body}`,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.NoBlending,
    ...more,
  });

// One triangle that covers the whole picture, and a camera that looks straight at it.
const SHEET = new THREE.BufferGeometry()
  .setAttribute("position", new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3))
  .setAttribute("uv", new THREE.Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2));
const FLAT = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const PAPER = new THREE.Color("#1f1e1e"); // the page's own --paper

const target = (mips = false) =>
  new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: mips, minFilter: mips ? THREE.LinearMipmapNearestFilter : THREE.LinearFilter });

class Lens {
  lens = { value: new THREE.Vector4(0.05, 400, 50, 0) };
  project = { value: new THREE.Vector4() };
  depth = new THREE.DepthTexture(1, 1);
  picture = new THREE.WebGLRenderTarget(1, 1, { samples: 4, depthTexture: this.depth });
  shade = target();
  blur = [target(), target()];
  glow = [target(), target(), target(true)];
  sheet = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(SHEET);
  private eye = { uDepth: { value: this.depth }, uLens: this.lens, uProject: this.project };

  // Shade where surfaces meet: ten points round each one, and how much of them stands above it. Each of a tile of
  // sixteen looks in its own directions, and developing the picture averages the tile.
  occlude = pass(
    /* glsl */ `${DEPTH}
    uniform float uReach;
    void main() {
      vec3 p = point(vUv);
      if (p.z > uLens.y * 0.8) { gl_FragColor = vec4(1.0, p.z, 0.0, 1.0); return; }
      vec3 l = p - point(vUv - vec2(uStep.x, 0.0)), r = point(vUv + vec2(uStep.x, 0.0)) - p;
      vec3 b = p - point(vUv - vec2(0.0, uStep.y)), t = point(vUv + vec2(0.0, uStep.y)) - p;
      vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t));
      n *= -sign(dot(n, p));
      float wide = min(uReach / p.z * uProject.y * 0.5, 0.09);
      vec2 tile = mod(floor(gl_FragCoord.xy), 4.0);
      float turn = fract((tile.x * 4.0 + mod(tile.y * 3.0 + tile.x * 2.0, 4.0)) * 0.0625 * 7.0) * 6.28318;
      float sum = 0.0;
      for (int i = 0; i < 10; i++) {
        float k = (float(i) + 0.6) / 10.0;
        float a = turn + float(i) * 2.399963;
        vec3 v = point(vUv + vec2(cos(a) * uProject.x / uProject.y, sin(a)) * wide * k) - p;
        float d = dot(v, v) / (uReach * uReach);
        sum += max(0.0, dot(v, n) / uReach - 0.03 - p.z * 0.00035 / uReach) / (d + 0.02) * max(0.0, 1.0 - d);
      }
      gl_FragColor = vec4(max(0.0, 1.0 - sum * 0.2), p.z, 0.0, 1.0);
    }`,
    { ...this.eye, uReach: { value: 1 } },
  );

  // Focus. First the picture at half size with each point's blur beside it, then every point gathers those whose
  // circle reaches it (after Dennis Gustafsson's single-pass bokeh), so nothing sharp bleeds into the background.
  gather = pass(
    /* glsl */ `${DEPTH}
    uniform sampler2D uShade; uniform float uMax;
    void main() {
      float z = reach(vUv);
      vec3 c = vec3(0.0);
      for (int i = 0; i < 4; i++) { vec3 s = texture2D(uFrom, vUv + (vec2(i % 2, i / 2) - 0.5) * uStep).rgb; c += s * s; }
      c *= 0.25;
      float luma = max(c.r, max(c.g, c.b));
      c *= mix(texture2D(uShade, vUv).x, 1.0, smoothstep(0.12, 0.6, luma));
      gl_FragColor = vec4(c, soft(z) * uMax);
    }`,
    { ...this.eye, uShade: { value: this.shade.texture }, uMax: { value: 10 } },
  );
  bokeh = pass(
    /* glsl */ `uniform float uMax;
    void main() {
      vec4 c = at(0.0, 0.0);
      float own = abs(c.a), near = smoothstep(-0.25, -1.2, c.a), all = 1.0, r = 1.0;
      vec3 sum = c.rgb;
      float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 0.9;
      for (float a = turn; r < uMax; a += 2.399963) {
        vec4 s = at(cos(a) * r, sin(a) * r);
        float reach = abs(s.a);
        if (s.a > c.a) reach = min(reach, own * 2.0); // what's behind can't spill over what's in front
        float m = smoothstep(r - 0.6, r + 0.6, reach);
        sum += mix(sum / all, s.rgb, m);
        near += m * smoothstep(-0.25, -1.2, s.a);
        all += 1.0;
        r += 1.35 / r;
      }
      gl_FragColor = vec4(sum / all, min(1.0, near / all));
    }`,
    { uMax: { value: 10 } },
  );

  // Glow: only what's bright, blurred once each way. Its smaller copies make the wide, faint part of the halo.
  pick = pass(/* glsl */ `
    vec3 bright(vec4 f) { vec3 c = f.rgb * f.rgb; float peak = max(c.r, max(c.g, c.b)); return c * smoothstep(0.5, 1.0, peak); }
    void main() { gl_FragColor = vec4((bright(at(-1.0, -1.0)) + bright(at(1.0, -1.0)) + bright(at(-1.0, 1.0)) + bright(at(1.0, 1.0))) * 0.25, 1.0); }`);
  spread = pass(
    /* glsl */ `uniform vec2 uAlong;
    void main() {
      vec3 c = at(0.0, 0.0).rgb * 0.227;
      for (int s = -1; s <= 1; s += 2) c += texture2D(uFrom, vUv + uAlong * uStep * 1.385 * float(s)).rgb * 0.316 + texture2D(uFrom, vUv + uAlong * uStep * 3.231 * float(s)).rgb * 0.0703;
      gl_FragColor = vec4(c, 1.0);
    }`,
    { uAlong: { value: new THREE.Vector2() } },
  );

  // Put together, straight to the screen.
  develop = pass(
    /* glsl */ `${DEPTH}
    uniform sampler2D uShade; uniform sampler2D uSoft; uniform sampler2D uGlow; uniform vec2 uHalf; uniform float uMax; uniform bool uFull;
    uniform vec3 uPaper; uniform float uCopy; uniform float uOpen;
    // one of the glow's smaller copies, enlarged without its pixels showing (a cubic filter in four samples)
    vec3 wide(int level) {
      vec2 n = vec2(textureSize(uGlow, level)), p = vUv * n - 0.5, i = floor(p), f = p - i, e = 1.0 - f;
      vec2 a = e * e * e / 6.0, d = f * f * f / 6.0, b = 2.0 / 3.0 - f * f * (2.0 - f) * 0.5, c = 1.0 - a - b - d;
      vec2 g = a + b, h = c + d, p0 = (i - 0.5 + b / g) / n, p1 = (i + 1.5 + d / h) / n;
      float l = float(level);
      return (textureLod(uGlow, p0, l).rgb * g.x + textureLod(uGlow, vec2(p1.x, p0.y), l).rgb * h.x) * g.y
           + (textureLod(uGlow, vec2(p0.x, p1.y), l).rgb * g.x + textureLod(uGlow, p1, l).rgb * h.x) * h.y;
    }
    void main() {
      vec3 c = texture2D(uFrom, vUv).rgb;
      if (uFull) {
        // a touch of sharpening, never enough to draw an outline
        c += clamp((c - (at(1.0, 0.0) + at(-1.0, 0.0) + at(0.0, 1.0) + at(0.0, -1.0)).rgb * 0.25) * 0.45, -0.05, 0.05);
        c = max(c, 0.0);
        float z = reach(vUv);
        c *= c;
        float sum = 0.0, all = 0.0;
        vec4 s = vec4(0.0);
        for (int i = 0; i < 4; i++) {
          vec2 o = vec2(i % 2, i / 2) * 2.0 - 1.0;
          vec2 q = texture2D(uShade, vUv + o * uHalf).xy;
          float w = max(0.01, 1.0 - abs(q.y - z) / (z * 0.03 + 0.03)); // only from the same surface
          sum += q.x * w; all += w;
          if (uLens.w > 0.001) s += texture2D(uSoft, vUv + o * uHalf * 0.7) * 0.25;
        }
        c *= mix(sum / all, 1.0, smoothstep(0.12, 0.6, max(c.r, max(c.g, c.b))));
        // behind the focus each point knows how soft it is; in front, softness spreads past the object's own edge
        if (uLens.w > 0.001) c = mix(c, s.rgb, max(smoothstep(0.3, 1.5, soft(z) * uMax), smoothstep(0.04, 0.5, s.a)));
        c = sqrt(c);
      }
      vec3 glow = textureLod(uGlow, vUv, 0.0).rgb * 0.5 + wide(1) * 0.4 + wide(3) * 0.4;
      c = 1.0 - (1.0 - c) * exp(-glow * 0.34);
      // beside the copy the room falls into shadow, right to the end of its lines (they stop at two fifths of the
      // window, .sheet in globals.css), but what's in it can still be made out
      float side = uCopy * (1.0 - smoothstep(0.2, 0.6, vUv.x));
      c = mix(c * (1.0 - 0.7 * side), uPaper, 0.44 * side);
      c = mix(uPaper, c, uOpen);
      float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
      gl_FragColor = vec4(c + n / 255.0, 1.0);
    }`,
    {
      ...this.eye,
      uShade: { value: this.shade.texture },
      uSoft: { value: this.blur[1].texture },
      uGlow: { value: this.glow[2].texture },
      uHalf: { value: new THREE.Vector2() },
      uMax: { value: 10 },
      uFull: { value: true },
      uPaper: { value: PAPER.clone().convertLinearToSRGB() },
      uCopy: { value: 0 },
      uOpen: { value: 0 },
    },
  );

  constructor() {
    // Drawn as if it were the screen, graded and in display colours: the same shaders serve for both.
    const p = this.picture as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean };
    p.isXRRenderTarget = true;
    p.texture.colorSpace = THREE.SRGBColorSpace;
    p.texture.internalFormat = "RGBA8";
    p.texture.generateMipmaps = false;
    this.depth.type = THREE.UnsignedIntType;
    this.sheet.frustumCulled = false;
  }

  // Asks for each shader the lens needs, for the kind of picture it will draw into.
  prepare(gl: THREE.WebGLRenderer, full: boolean) {
    const always: [THREE.ShaderMaterial, THREE.WebGLRenderTarget | null][] = [[this.pick, this.glow[0]], [this.spread, this.glow[1]], [this.develop, null]];
    const focus: typeof always = [[this.occlude, this.shade], [this.gather, this.blur[0]], [this.bokeh, this.blur[1]]];
    return [...(full ? focus : []), ...always].map(([material, to]) => {
      this.sheet.material = material;
      gl.setRenderTarget(to);
      return gl.compileAsync(this.sheet, FLAT);
    });
  }

  private draw(gl: THREE.WebGLRenderer, material: THREE.ShaderMaterial, from: THREE.Texture, to: THREE.WebGLRenderTarget | null, step = from) {
    const { width, height } = step.image as { width: number; height: number };
    material.uniforms.uFrom.value = from;
    material.uniforms.uStep.value.set(1 / width, 1 / height);
    this.sheet.material = material;
    gl.setRenderTarget(to);
    gl.render(this.sheet, FLAT);
  }

  // `full` is off on phones: no focus and no contact shade, only the glow.
  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, full: boolean) {
    const [width, height] = [gl.domElement.width, gl.domElement.height].map((x) => Math.max(1, Math.round(x * pace.scale)));
    if (this.picture.width !== width || this.picture.height !== height) {
      const fit = (t: THREE.WebGLRenderTarget, by: number) => t.setSize(Math.max(1, Math.round(width / by)), Math.max(1, Math.round(height / by)));
      this.picture.setSize(width, height);
      for (const t of [this.shade, ...this.blur]) fit(t, 2);
      this.glow.forEach((t, i) => fit(t, i ? 8 : 4));
      this.develop.uniforms.uHalf.value.set(1 / this.shade.width, 1 / this.shade.height);
      size.set([width, height]);
    }
    const m = camera.projectionMatrix.elements;
    this.project.value.set(m[0], m[5], m[8], m[9]);
    this.lens.value.set(camera.near, camera.far, rigState.distance, full ? rigState.blur : 0);
    const most = (height / 2) * 0.0125; // the widest circle, in half-size pixels
    for (const x of [this.gather, this.bokeh, this.develop]) x.uniforms.uMax.value = most;
    this.develop.uniforms.uFull.value = full;
    this.develop.uniforms.uCopy.value = isWide() ? size[2] : 0;
    this.develop.uniforms.uOpen.value = size[3];
    this.occlude.uniforms.uReach.value = Math.max(0.12, Math.min(2.4, rigState.distance * 0.042));

    gl.setRenderTarget(this.picture);
    gl.render(scene, camera);
    const auto = gl.autoClear;
    gl.autoClear = false;
    const from = this.picture.texture;
    if (full) {
      this.draw(gl, this.occlude, this.depth, this.shade, this.shade.texture);
      if (rigState.blur > 0.001) {
        this.draw(gl, this.gather, from, this.blur[0]);
        this.draw(gl, this.bokeh, this.blur[0].texture, this.blur[1]);
      }
    }
    this.draw(gl, this.pick, from, this.glow[0]);
    this.spread.uniforms.uAlong.value.set(1.6, 0);
    this.draw(gl, this.spread, this.glow[0].texture, this.glow[1]);
    this.spread.uniforms.uAlong.value.set(0, 1);
    this.draw(gl, this.spread, this.glow[1].texture, this.glow[2]);
    this.draw(gl, this.develop, from, null);
    gl.autoClear = auto;
  }

  dispose() {
    [this.picture, this.depth, SHEET, this.occlude, this.gather, this.bokeh, this.pick, this.spread, this.develop, this.shade, ...this.blur, ...this.glow].forEach((x) => x.dispose());
  }
}

export default function Finish({ full }: { full: boolean }) {
  const lens = useMemo(() => new Lens(), []);
  useEffect(() => () => lens.dispose(), [lens]);
  useFrame(({ gl, scene, camera, clock }) => finish(lens, gl, scene, camera as THREE.PerspectiveCamera, full, clock.elapsedTime), 1);
  return null;
}

// The first picture waits until the graphics driver has every shader ready. It works on them side by side while the page
// stays free to read and scroll; drawing straight away would freeze it until the last one was done.
let asked: THREE.WebGLRenderer | undefined;
async function prepare(lens: Lens, gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, full: boolean) {
  if (asked === gl) return;
  gl.setClearColor(PAPER);
  gl.clear();
  if (!rigState.built) return;
  asked = gl;
  const enough = new Promise((done) => setTimeout(done, 8000));
  await Promise.race([Promise.all([gl.compileAsync(scene, camera), ...lens.prepare(gl, full)]), enough]);
  rigState.drawing = true;
}

let born = -1;
function finish(lens: Lens, gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, full: boolean, now: number) {
  if (!rigState.drawing) return void prepare(lens, gl, scene, camera, full && pace.full);
  if (born < 0) born = now;
  // nothing to read while exploring, so the picture opens up
  size[2] += ((rigState.explore ? 0 : 1) - size[2]) * 0.08;
  // the studio lights come up once, when the page opens, out of the page's own colour
  size[3] = THREE.MathUtils.smoothstep((now - born) / 1.5, 0, 1);
  lens.render(gl, scene, camera, full && pace.full);
}
