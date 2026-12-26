"use client";

import { Environment } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { uNight } from "./cityMaterial";
import { uGrade } from "./Finish";
import type { Plan } from "./plan";
import { HAZE, MIST, SKY, studioTurn, uTime } from "./materials";
import { rigState } from "./stations";

// Light. The sun has just gone down: a warm band low in the sky on one side, a cool grey dome above it with thin cloud,
// and the last direct light raking across the roofs. The sun keeps its place relative to the camera, as if the chip
// were on a turntable in front of you, so every stop is lit as well as the last.

const SUN_TURN = 2.25; // from the camera round to the sun, in radians
const SUN_RISE = 0.42; // its height above the horizon

// Haze. Near the camera it is the page's charcoal; toward the horizon it takes on the light of the sky behind it, so
// the board melts into the dusk instead of ending in front of it. Three's own fog has one colour for all directions.
const MELT = /* glsl */ `
  // how much of the sky's colour there is at a height y above the horizon, or below it
  float melt(float y) { return y < 0.0 ? 0.85 * exp(y * 7.0) : mix(0.85, 1.0, smoothstep(0.0, 0.07, y)); }
`;
const toSun = new Float32Array(2);
const against = (hex: string) => {
  const [c, h] = [new THREE.Color(hex), new THREE.Color(SKY.haze)];
  return `vec3(${[c.r / h.r, c.g / h.g, c.b / h.b].map((x) => x.toFixed(4)).join(", ")})`;
};
const chunk = THREE.ShaderChunk;
chunk.fog_pars_vertex = "#ifdef USE_FOG\nvarying float vFogDepth; varying vec3 vFar;\n#endif";
chunk.fog_vertex = "#ifdef USE_FOG\nvFogDepth = -mvPosition.z; vFar = (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;\n#endif";
chunk.fog_pars_fragment = "#ifdef USE_FOG\nuniform vec3 fogColor; uniform float fogDensity; uniform vec2 uToSun; varying float vFogDepth; varying vec3 vFar;\n" + MELT + "\n#endif";
chunk.fog_fragment = /* glsl */ `
  #ifdef USE_FOG
    vec3 far = normalize(vFar);
    float sunward = dot(normalize(far.xz + 1e-5), uToSun) * 0.5 + 0.5;
    vec3 dusk = mix(vec3(1.0), mix(${against(SKY.low)}, ${against(SKY.glow)}, pow(sunward, 4.0)), melt(far.y));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * dusk, 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth));
  #endif
`;
for (const id of ["basic", "standard", "physical"] as const) THREE.ShaderLib[id].uniforms.uToSun = { value: toSun };

const VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
// The backdrop: charcoal overhead, lighter toward the horizon, warm only where the sun went, with long thin clouds that
// catch the last of it from below.
const SKY_GLSL = /* glsl */ `${MELT}
  varying vec3 vDir;
  uniform vec3 uHaze; uniform vec3 uLow; uniform vec3 uGlow; uniform vec3 uHigh; uniform float uNight; uniform float uSun; uniform float uTime;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
  void main() {
    vec3 d = normalize(vDir);
    float side = dot(normalize(d.xz + 1e-5), vec2(cos(uSun), sin(uSun))) * 0.5 + 0.5;
    float h = max(d.y, 0.0);
    vec3 low = mix(uHaze, mix(uLow, uGlow, pow(side, 4.0)), melt(d.y));
    vec3 c = mix(uHigh, low, exp(-h * mix(7.0, 5.0, side)));
    if (d.y > 0.004) {
      float a = uSun + 0.6;
      vec2 p = mat2(cos(a), -sin(a), sin(a), cos(a)) * d.xz / (d.y + 0.09) * vec2(0.55, 2.1) + uTime * vec2(0.004, 0.0);
      float f = noise(p) * 0.5 + noise(p * 2.1 + 9.0) * 0.27 + noise(p * 4.7 + 3.0) * 0.15 + noise(p * 9.8) * 0.08;
      float cloud = smoothstep(0.42, 0.78, f) * smoothstep(0.004, 0.09, d.y) * (1.0 - smoothstep(0.3, 0.9, d.y));
      c = mix(c, mix(uLow * 1.15, uGlow * 1.25, pow(side, 3.0)) * mix(1.0, 0.72, smoothstep(0.0, 0.4, h)), cloud * 0.5);
    }
    gl_FragColor = vec4(c * mix(1.0, 0.74, uNight), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
// What the city's glass reflects: the same dusk at its true brightness, over dark ground, with a skyline on the horizon.
const MIRROR = /* glsl */ `
  varying vec3 vDir;
  float h1(float p) { return fract(sin(p * 91.7) * 4375.5); }
  void main() {
    vec3 d = normalize(vDir);
    float side = d.x * 0.5 + 0.5;
    float h = max(d.y, 0.0);
    vec3 c = mix(vec3(0.44, 0.46, 0.5), vec3(1.5, 0.98, 0.64), pow(side, 4.0)) * exp(-h * 3.4) * 1.7 + vec3(0.4, 0.43, 0.48) * smoothstep(-0.05, 0.9, d.y);
    c += vec3(3.4, 2.2, 1.35) * pow(max(0.0, dot(d, normalize(vec3(1.0, 0.16, 0.0)))), 30.0);
    c *= 0.84 + 0.32 * smoothstep(0.2, 0.8, sin(d.y * 26.0 + sin(d.x * 5.0 + d.z * 3.0) * 1.6) * 0.5 + 0.5);
    float a = atan(d.z, d.x) * 14.0;
    float town = 0.05 + 0.16 * h1(floor(a)) * h1(floor(a * 0.31) + 7.0);
    c = mix(c, vec3(0.05, 0.05, 0.052), smoothstep(town + 0.012, town, d.y));
    gl_FragColor = vec4(c, 1.0);
  }
`;

function buildSky() {
  const uSun = { value: 0 };
  const color = (hex: string) => ({ value: new THREE.Color(hex) });
  const backdrop = new THREE.ShaderMaterial({
    uniforms: { uHaze: color(SKY.haze), uLow: color(SKY.low), uGlow: color(SKY.glow), uHigh: color(SKY.high), uNight, uSun, uGrade, uTime },
    vertexShader: VERTEX,
    fragmentShader: SKY_GLSL,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
  });
  const mirror = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: MIRROR, side: THREE.BackSide, depthWrite: false });
  return { backdrop, mirror, uSun };
}

export default function Studio({ plan, shadows }: { plan: Plan; shadows: number }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const flood = useRef<THREE.PointLight>(null);
  const dome = useRef<THREE.Mesh>(null);
  const sky = useMemo(() => buildSky(), []);
  useFrame(({ scene, camera, pointer }) => stage(plan, scene, camera, pointer, sun.current!, flood.current!, dome.current!, sky.uSun), -50);
  return (
    <>
      <fogExp2 attach="fog" args={[SKY.haze, 0.01]} />
      <mesh ref={dome} material={sky.backdrop} renderOrder={-10} frustumCulled={false} raycast={() => {}}>
        <sphereGeometry args={[60, 48, 32]} />
      </mesh>
      <Environment resolution={256} frames={1}>
        <mesh material={sky.mirror}>
          <sphereGeometry args={[60, 64, 32]} />
        </mesh>
      </Environment>
      <directionalLight ref={sun} castShadow color="#ffdcb8" shadow-mapSize={[shadows, shadows]} shadow-bias={-0.0003} shadow-normalBias={0.02} shadow-radius={2}>
        <orthographicCamera attach="shadow-camera" args={[-21, 21, 21, -21, 1, 150]} />
      </directionalLight>
      {/* the floodlight in front of whichever object you're visiting */}
      <pointLight ref={flood} color="#fff4e8" decay={0} distance={7} />
    </>
  );
}

let sway = 0;
function stage(plan: Plan, scene: THREE.Scene, camera: THREE.Camera, pointer: THREE.Vector2, sun: THREE.DirectionalLight, flood: THREE.PointLight, dome: THREE.Mesh, uSun: { value: number }) {
  const a = rigState.camera.angle + Math.PI + SUN_TURN;
  const night = uNight.value;
  sun.position.set(Math.cos(a) * Math.cos(SUN_RISE), Math.sin(SUN_RISE), Math.sin(a) * Math.cos(SUN_RISE)).multiplyScalar(75);
  sun.intensity = 4.5 - 3.1 * night;
  // shadows reach as far as the picture does: the whole workbench in the wide shots, only the city up close
  const reach = THREE.MathUtils.clamp(rigState.distance * 1.15, 21, 46);
  const lens = sun.shadow.camera;
  if (Math.abs(lens.right - reach) > 0.05) {
    lens.left = lens.bottom = -reach;
    lens.right = lens.top = reach;
    lens.updateProjectionMatrix();
  }
  uSun.value = a;
  toSun.set([Math.cos(a), Math.sin(a)]);
  dome.position.copy(camera.position);
  // From above, haze is relative to the lens: a wide shot is as clear as a close one. Lower down it's the air itself,
  // and what stands behind the city falls back into it.
  if (scene.fog instanceof THREE.FogExp2) {
    scene.fog.density = THREE.MathUtils.lerp(MIST, HAZE / Math.max(9, rigState.distance), THREE.MathUtils.smoothstep(camera.position.y, 5, 16));
    scene.fog.color.set(SKY.haze).multiplyScalar(1 - 0.26 * night).convertSRGBToLinear(); // as dark as the sky it meets; three will undo the conversion
  }
  scene.environmentRotation.y = a;
  scene.environmentIntensity = 0.8 - 0.4 * night;
  // the studio lights follow the camera too, and slide a little over the metal as the pointer moves
  sway += (pointer.x - sway) * 0.04;
  studioTurn.y = rigState.camera.angle + Math.PI / 2 + sway * 0.22 + Math.sin(uTime.value * 0.13) * 0.05;
  const near = rigState.approach.reduce((best, v, i, all) => (v > all[best] ? i : best), 0);
  const p = plan.plazas[near];
  const [c, s] = [Math.cos(p.heading), Math.sin(p.heading)];
  flood.position.set(p.x + c * 3.6 + s * 2.4, 4.2, p.z + s * 3.6 - c * 2.4);
  flood.intensity = 2.6 * THREE.MathUtils.smoothstep(rigState.approach[near], 0.5, 0.95);
}
