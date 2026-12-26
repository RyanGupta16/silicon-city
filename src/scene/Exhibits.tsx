"use client";

import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { ease, lit, RISE_GLSL, uRise, uTime } from "./materials";
import { EXHIBIT_SCALE, PLAZA_R, type Plan } from "./plan";
import { printFor } from "./prints";
import { prefersReducedMotion, rigState } from "./stations";

// The project objects (modelled by scripts/models). Each is an assembly: `uBuilt` runs it from its exploded drawing (0)
// to the finished piece (1), every part travelling along its own axis and seating in order. What each point is made of
// is a number that looks up a row of the table below, so an object draws in two calls: solid, then glass.

const FILE = "/models/exhibits.bin";

// Colour, roughness, metal, lacquer, light, and the kind of grain: 1 stone, 2 leather, 3 cloth, 4 printed, 5 a screen.
type Surface = [color: string, roughness: number, metal?: number, lacquer?: number, light?: number, grain?: number];
const SURFACES: Record<string, Surface> = {
  stone: ["#302f30", 0.44, 0, 0.3, 0, 1],
  steel: ["#cbcbcd", 0.23, 1],
  gunmetal: ["#4c4d52", 0.34, 1],
  brass: ["#cfa55c", 0.24, 1],
  copper: ["#d07a4a", 0.22, 1],
  black: ["#15161a", 0.38, 0, 0.6],
  rubber: ["#1d1e21", 0.72],
  enamel: ["#ffffff", 0.36, 0.1, 0.75],
  ceramic: ["#e9e2d4", 0.32, 0, 0.5],
  paper: ["#e8dfcb", 0.8],
  edge: ["#c4b89d", 0.9],
  ink: ["#2b2927", 0.7],
  leather: ["#774a2b", 0.5, 0, 0.18, 0, 2],
  strap: ["#4a2c1b", 0.46, 0, 0.24, 0, 2],
  cap: ["#1b1b1f", 0.86, 0, 0, 0, 3],
  thread: ["#c79a3c", 0.6, 0.2],
  cell: ["#16263f", 0.18, 0.6, 0.8],
  cloth: ["#ffffff", 0.82, 0, 0, 0, 3],
  print: ["#ffffff", 0.7, 0, 0, 0, 4],
  screen: ["#ffffff", 0.25, 0, 1, 1.15, 5],
  light: ["#dfeaf0", 0.4, 0, 0.5, 1.5],
  core: ["#eaf4fa", 0.4, 0, 0.5, 2.6],
  lamp: ["#cfdde6", 0.5, 0, 0, 0.55],
  glass: ["#eef3f5", 0.04, 0, 0, 0.14],
  tint: ["#ffffff", 0.05, 0, 0, 0.34],
};
const NAMES = Object.keys(SURFACES);
// The project's own colour, on the parts that carry its idea.
const HUE = ["#135f48", "#c4513c", "#463c76", "#ad521a", "#7a2549", "#184c86", "#9c7f30", "#3a3a3c"];
const CLOTH = ["#135f48", "#c4513c", "#3f3569", "#ad521a", "#7a2549", "#184c86", "#26272b", "#3a3a3c"];

function palette(district: number) {
  const c = new THREE.Color();
  const tint = NAMES.map((name) => {
    const hue = name === "enamel" || name === "tint" ? HUE[district] : name === "cloth" ? CLOTH[district] : SURFACES[name][0];
    c.set(hue);
    if (name === "tint") c.lerp(new THREE.Color("#ffffff"), 0.35);
    return new THREE.Vector4(c.r, c.g, c.b, SURFACES[name][1]);
  });
  const coat = NAMES.map((name) => new THREE.Vector4(...[2, 3, 4, 5].map((k) => (SURFACES[name][k] as number) ?? 0)));
  return { tint, coat };
}

// ---- The file: zipped, every column of numbers stored as differences between neighbours, a byte at a time.
type Model = { glass: boolean; near: number; far: number; geometry: THREE.BufferGeometry };
type Kit = { span: number; parts: number[][]; objects: Model[][] };
type Head = { span: number; parts: number[][]; objects: { first: number; surfaces: string[]; meshes: { glass: boolean; points: number; near: number; far: number }[] }[] };

const breath = () => new Promise((done) => setTimeout(done));

async function unpack(data: ArrayBuffer): Promise<Kit> {
  const bytes = new Uint8Array(data);
  const size = new DataView(data).getUint32(0, true);
  const head: Head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + size)));
  let at = 4 + size;
  const read = (into: Int16Array | Uint8Array | Uint32Array, width: number, { count = into.length, step = 1, from = 0, map = (v: number) => v } = {}) => {
    for (let i = 0, last = 0; i < count; i++) {
      let code = 0;
      for (let b = 0; b < width; b++) code |= bytes[at + i + b * count] << (8 * b);
      last += code & 1 ? -(code + 1) / 2 : code / 2;
      into[from + i * step] = map(last);
    }
    at += count * width;
  };
  const objects: Model[][] = [];
  for (const { first, surfaces, meshes } of head.objects) {
    await breath(); // one object at a time, with room for the page in between
    const row = surfaces.map((s) => NAMES.indexOf(s));
    objects.push(meshes.map(({ glass, points: count, near, far }) => {
      const place = new Int16Array(count * 6); // x y z, part, normal folded onto a square
      for (let q = 0; q < 6; q++) read(place, 3, { count, step: 6, from: q, map: q === 3 ? (v) => v + first : undefined });
      const look = new Uint8Array(count * 4); // openness, surface, u v
      for (let q = 0; q < 4; q++) read(look, 2, { count, step: 4, from: q, map: q === 1 ? (v) => row[v] : undefined });
      const index = new Uint32Array(near + far);
      read(index, 3, { count: near });
      read(index, 3, { count: far, from: near });
      const geometry = new THREE.BufferGeometry();
      const shared = new THREE.InterleavedBuffer(place, 6);
      geometry.setAttribute("position", new THREE.InterleavedBufferAttribute(shared, 3, 0, true));
      geometry.setAttribute("aPart", new THREE.InterleavedBufferAttribute(shared, 1, 3, true));
      geometry.setAttribute("normal", new THREE.InterleavedBufferAttribute(shared, 2, 4, true));
      geometry.setAttribute("aLook", new THREE.BufferAttribute(look, 4, true));
      geometry.setIndex(new THREE.BufferAttribute(index, 1));
      geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.6, 0), 4);
      return { glass, near, far, geometry };
    }));
  }
  return { span: head.span, parts: head.parts, objects };
}
class KitLoader extends THREE.Loader<Kit> {
  load(url: string, onLoad: (kit: Kit) => void, _?: (e: ProgressEvent) => void, onError?: (e: unknown) => void) {
    fetch(url)
      .then((r) => {
        if (!r.ok || !r.body) throw new Error(`${url}: ${r.status}`);
        return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
      })
      .then(unpack)
      .then(onLoad)
      .catch((e) => onError?.(e));
  }
}

// ---- Motion and materials, on the graphics card.
const ROW = 4; // texels per part: travel + order, motion, direction, pivot
const PARTS_GLSL = /* glsl */ `
  ${RISE_GLSL}
  attribute float aPart; attribute vec4 aLook;
  uniform sampler2D uParts; uniform float uBuilt; uniform float uTime; uniform float uSpan; uniform vec2 uSite;
  varying vec4 vLook; varying float vPulse; varying vec3 vRest; varying vec3 vMarks;
  vec4 partRow(int k) { int i = int(aPart * 32767.0 + 0.5) * ${ROW} + k; return texelFetch(uParts, ivec2(i % 256, i / 256), 0); }
  vec3 about(vec3 v, vec3 k, float a) { float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }
  vec3 unfold(vec2 e) { vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y)); float t = max(-v.z, 0.0); v.x += v.x >= 0.0 ? -t : t; v.y += v.y >= 0.0 ? -t : t; return normalize(v); }
  // how far round a turning part is; one that glows also nods with the rest of its object
  float turned(vec4 mv) {
    int type = int(mv.x + 0.5);
    if (type == 4) return (uTime * mv.y + mv.z) * 6.28318;
    if (type == 5) return mv.w * sin((uTime * mv.y + mv.z) * 6.28318);
    if (type == 7) return mv.w * sin(uTime * 0.05 * 6.28318);
    return 0.0;
  }
  vec3 partNormal(vec3 n) { float a = turned(partRow(1)); return a == 0.0 ? n : about(n, partRow(2).xyz, a); }
  vec3 partPosition(vec3 p) {
    vec4 ex = partRow(0); vec4 mv = partRow(1); vec3 dir = partRow(2).xyz;
    p *= uSpan;
    vRest = p;
    vLook = aLook;
    int type = int(mv.x + 0.5);
    float ph = uTime * mv.y + mv.z;
    float beat = exp(-pow(abs(fract(ph) - 0.5) * 7.0, 2.0));
    vPulse = type == 7 ? beat : -1.0;
    if (type == 1) p += dir * fract(ph);                                   // roll along a lane
    else if (type == 2) p += dir * mv.w * beat;                            // lift as a pulse goes by
    else if (type == 3) p += dir * mv.w * (0.5 + 0.5 * sin(ph * 6.28318)); // there and back
    else if (type == 6) p += dir * mv.w * sin(ph * 6.28318);               // about its place
    else { float a = turned(mv); if (a != 0.0) { vec3 o = partRow(3).xyz; p = o + about(p - o, dir, a); } }
    // seat this part: later parts wait for earlier ones
    float t = clamp((uBuilt - ex.w * 0.62) / 0.38, 0.0, 1.0);
    t = 1.0 - pow(1.0 - t, 3.0);
    p += ex.xyz * (1.0 - t);
    vLook.x = mix(1.0, vLook.x, t); // a part in mid-air has nothing beside it to shade it
    p.y *= riseAt(uSite);
    return p;
  }
`;
const LOOK_GLSL = /* glsl */ `
  varying vec4 vLook; varying float vPulse; varying vec3 vRest; varying vec3 vMarks;
  uniform vec4 uTint[${NAMES.length}]; uniform vec4 uCoat[${NAMES.length}]; uniform sampler2D uPrint;
  float speck(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float grain(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(speck(i), speck(i + vec3(1, 0, 0)), f.x), mix(speck(i + vec3(0, 1, 0)), speck(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(speck(i + vec3(0, 0, 1)), speck(i + vec3(1, 0, 1)), f.x), mix(speck(i + vec3(0, 1, 1)), speck(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  // tilt a normal by the slope of a height, as a bump map does
  vec3 bumped(vec3 n, float h) {
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
    vec3 r1 = cross(py, n), r2 = cross(n, px);
    float d = dot(px, r1);
    return normalize(abs(d) * n - sign(d) * (dFdx(h) * r1 + dFdy(h) * r2));
  }
`;

// Machined metal smears its reflections across the tool marks, which is what draws the bright wedges round a turned
// face. The normal used for reflections leans toward the eye, but only across the marks (after Filament).
const BRUSHED = THREE.ShaderChunk.lights_fragment_maps.replace(
  /radiance \+= getIBLRadiance\( geometryViewDir, geometryNormal, material\.roughness \);/,
  /* glsl */ `
  vec3 facing = geometryNormal;
  if (coat.x > 0.5 && dot(vMarks, vMarks) > 0.2) {
    vec3 along = normalize(vMarks);
    vec3 across = normalize(cross(cross(along, geometryViewDir), along));
    facing = normalize(mix(geometryNormal, across, 0.62));
  }
  radiance += getIBLRadiance(geometryViewDir, facing, material.roughness);`,
);

type Shared = Record<string, THREE.IUniform>;
function patch(shared: Shared, kind: "solid" | "glass" | "shadow") {
  return (shader: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${PARTS_GLSL}`)
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = partNormal(unfold(normal.xy));\nvMarks = aLook.z + aLook.w < 0.001 ? vec3(0.0) : normalMatrix * partNormal(unfold((aLook.zw * 255.0 - 1.0) / 127.0 - 1.0));")
      .replace("#include <begin_vertex>", "vec3 transformed = partPosition(position);");
    if (kind === "shadow") {
      shader.vertexShader = shader.vertexShader.replace("vMarks = aLook", "// vMarks = aLook");
      return;
    }
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${LOOK_GLSL}`)
      .replace(
        "#include <color_fragment>",
        /* glsl */ `
        int which = int(vLook.y * 255.0 + 0.5);
        vec4 tint = uTint[which], coat = uCoat[which];
        int texture_ = int(coat.w + 0.5);
        diffuseColor.rgb = tint.rgb;
        float height = 0.0;
        if (texture_ == 1) { float g = grain(vRest * 46.0) * 0.6 + grain(vRest * 130.0) * 0.4; diffuseColor.rgb *= 0.72 + 0.56 * g; }
        else if (texture_ == 2) {
          float g = grain(vRest * 96.0);
          height = (g * 0.0026 + grain(vRest * 215.0) * 0.0009) * (1.0 - smoothstep(0.3, 0.9, length(fwidth(vRest)) * 96.0));
          diffuseColor.rgb *= 0.86 + 0.2 * grain(vRest * 5.0) + 0.1 * g;
        }
        else if (texture_ == 3) height = sin(vRest.x * 210.0) * sin((vRest.y + vRest.z) * 210.0) * 0.0009 * (1.0 - smoothstep(0.6, 1.8, length(fwidth(vRest)) * 210.0));
        else if (texture_ >= 4) diffuseColor.rgb = texture2D(uPrint, vLook.zw).rgb * (texture_ == 5 ? 0.05 : 1.0);`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = tint.a;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = coat.x;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nif (height != 0.0) normal = bumped(normal, height);");
    if (kind === "glass")
      // clear face-on, brighter and denser toward its edges
      shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", "diffuseColor.a = mix(coat.z, 0.8, pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.4));\n#include <opaque_fragment>");
    else
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = (texture_ == 5 ? texture2D(uPrint, vLook.zw).rgb : tint.rgb) * coat.z * (vPulse < 0.0 ? 1.0 : mix(0.5, 1.0, vPulse)) + (coat.z == 0.0 ? tint.rgb * max(vPulse, 0.0) * 0.7 : vec3(0.0));")
        .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.clearcoat = coat.y;")
        .replace("#include <lights_fragment_maps>", BRUSHED)
        .replace(
          "#include <aomap_fragment>",
          /* glsl */ `
          float openness = vLook.x;
          reflectedLight.indirectDiffuse *= openness;
          reflectedLight.directDiffuse *= mix(1.0, openness, 0.45);
          clearcoatSpecularIndirect *= smoothstep(0.0, 0.75, openness);
          reflectedLight.indirectSpecular *= computeSpecularOcclusion(saturate(dot(geometryNormal, geometryViewDir)), openness, material.roughness);`,
        );
  };
}

type Site = { ready: boolean; group: THREE.Group; built: { value: number }; district: number; meshes: { model: Model; mesh: THREE.Mesh }[] };
export default function Exhibits({ plan, few, onEnter }: { plan: Plan; few: boolean; onEnter?: (district: number) => void }) {
  const kit = useLoader(KitLoader, FILE);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const still = useMemo(() => prefersReducedMotion(), []);

  const { sites, trash } = useMemo(() => {
    const { parts, span, objects } = kit;
    const data = new Float32Array(256 * Math.ceil((parts.length * ROW) / 256) * 4);
    parts.forEach((p, i) => data.set(p, i * ROW * 4));
    const table = new THREE.DataTexture(data, 256, data.length / 1024, THREE.RGBAFormat, THREE.FloatType);
    table.needsUpdate = true;

    const trash: { dispose(): void }[] = [table];
    const sites = plan.plazas.map((l): Site => {
      const built = { value: 1 };
      const { tint, coat } = palette(l.district);
      const print = printFor(l.district);
      trash.push(print);
      const shared: Shared = {
        uParts: { value: table }, uSpan: { value: span }, uSite: { value: new THREE.Vector2(l.x, l.z) }, uBuilt: built, uTime, uRise,
        uTint: { value: tint }, uCoat: { value: coat }, uPrint: { value: print },
      };
      const group = new THREE.Group();
      group.name = `exhibit-${l.district}`;
      group.position.set(l.x, 0, l.z);
      group.rotation.y = Math.PI / 2 - l.heading;
      group.scale.setScalar(EXHIBIT_SCALE);
      const shadow = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
      shadow.onBeforeCompile = patch(shared, "shadow");
      trash.push(shadow);
      const meshes = objects[l.district].map((model) => {
        const kind = model.glass ? "glass" : "solid";
        const material = lit(gl, new THREE.MeshPhysicalMaterial({ clearcoat: model.glass ? 0 : 1, clearcoatRoughness: 0.12, metalness: 1, roughness: 1 }), model.glass ? 1.1 : 1);
        if (model.glass) material.setValues({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ior: 1.5 });
        material.onBeforeCompile = patch(shared, kind);
        material.customProgramCacheKey = () => `exhibit-${kind}`;
        trash.push(material);
        const mesh = new THREE.Mesh(model.geometry, material);
        mesh.customDepthMaterial = shadow;
        mesh.castShadow = mesh.receiveShadow = !model.glass;
        mesh.frustumCulled = false; // parts travel outside the resting bounds
        mesh.raycast = () => {};
        if (model.glass) mesh.renderOrder = 2;
        group.add(mesh);
        return { model, mesh };
      });
      return { ready: false, group, built, district: l.district, meshes };
    });
    return { sites, trash };
  }, [kit, plan, gl]);

  useLayoutEffect(() => admit(sites, gl, scene, camera), [sites, gl, scene, camera]);
  useLayoutEffect(() => () => trash.forEach((x) => x.dispose()), [trash]);

  useFrame(({ camera }, dt) => drive(sites, still, few, camera, Math.min(dt, 0.05)));

  return (
    <>
      {sites.map((s) => (
        <primitive key={s.district} object={s.group} />
      ))}
      {/* click targets: plain cylinders in place of the detailed meshes */}
      {plan.plazas.map((l) => (
        <mesh
          key={l.district}
          visible={false}
          position={[l.x, 1.7, l.z]}
          onClick={(e) => {
            e.stopPropagation();
            onEnter?.(l.district);
          }}
          onPointerOver={(e) => e.pointerType !== "touch" && point(l.district)}
          onPointerOut={() => point(-1)}
        >
          <cylinderGeometry args={[PLAZA_R, PLAZA_R, 3.4, 12]} />
        </mesh>
      ))}
    </>
  );
}

// An object joins the picture once the graphics driver has its shaders ready, so its arrival never holds up the page.
function admit(sites: Site[], gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  for (const s of sites) void gl.compileAsync(s.group, camera, scene).then(() => (s.ready = true));
}

function point(district: number) {
  rigState.object = district;
  document.body.style.cursor = district >= 0 ? "pointer" : "";
}

// Every object stands on a turntable that keeps its face to you, from the street or from the air.
export function turnTable(object: THREE.Object3D, { position: eye }: THREE.Camera, dt: number) {
  const gap = Math.atan2(eye.x - object.position.x, eye.z - object.position.z) - object.rotation.y;
  object.rotation.y += Math.atan2(Math.sin(gap), Math.cos(gap)) * (1 - Math.exp(-dt * 3.2));
}

// An object comes apart as the camera sets out for it and is whole again before the camera arrives. It's tied to the
// scroll position, so it runs backwards just as well.
const view = new THREE.Frustum();
const matrix = new THREE.Matrix4();
const around = new THREE.Sphere(new THREE.Vector3(), 3.4);
function drive(sites: Site[], still: boolean, few: boolean, camera: THREE.Camera, dt: number) {
  view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  for (const s of sites) {
    turnTable(s.group, camera, dt);
    around.center.copy(s.group.position).setY(1.4);
    s.group.visible = s.ready && view.intersectsSphere(around); // an object outside the picture isn't drawn
    const p = still ? 1 : rigState.approach[s.district];
    const visiting = rigState.approach[s.district] > 0.02;
    // the one you're visiting, or standing beside, in full; the rest in their light versions
    const full = visiting || camera.position.distanceTo(around.center) < (few ? 5 : 10);
    for (const { model, mesh } of s.meshes) {
      model.geometry.setDrawRange(full ? 0 : model.near, full ? model.near : model.far);
      if (few) mesh.castShadow = !model.glass && visiting;
    }
    s.built.value = p <= 0 ? 1 : p < 0.35 ? 1 - ease(p / 0.35) : Math.min(1, (p - 0.35) / 0.6);
  }
}
