import * as THREE from "three";

// The set: the sky, the haze and the materials. The top of the sky is the page's own charcoal (app/globals.css).
export const SKY = { high: "#1f1e1e", low: "#4c4a4a", glow: "#b3987f", haze: "#373534" };
export const HAZE = 0.15; // fog density × distance to the subject, seen from above
export const MIST = 0.0145; // fog density down among the parts

// ---- The photographer's lights. Metal, glass and lacquer look like what they reflect, so everything machined is lit
// as a product would be in a studio: a wide panel overhead, two tall strips, a warm lamp behind, and a dark room.
const ROOM = /* glsl */ `
  varying vec3 vDir;
  float panel(vec3 d, vec3 c, vec3 up, vec2 size, float edge) {
    vec3 u = normalize(cross(up, c)); vec3 v = cross(c, u);
    float t = dot(d, c);
    vec2 p = abs(vec2(dot(d, u), dot(d, v)) / max(t, 1e-3)) - size;
    return t > 0.0 ? (1.0 - smoothstep(0.0, edge, p.x)) * (1.0 - smoothstep(0.0, edge, p.y)) : 0.0;
  }
  void main() {
    vec3 d = normalize(vDir);
    vec3 c = mix(vec3(0.05, 0.05, 0.052), vec3(0.3, 0.3, 0.31), smoothstep(-0.1, 0.7, d.y));
    c += vec3(0.12, 0.1, 0.085) * exp(-abs(d.y) * 9.0);
    c += vec3(1.0, 0.97, 0.93) * 3.4 * panel(d, normalize(vec3(-0.25, 1.0, -0.42)), vec3(0.0, 0.0, 1.0), vec2(0.72, 0.4), 0.42);
    c += vec3(1.0, 0.98, 0.96) * 3.8 * panel(d, normalize(vec3(-1.0, 0.34, 0.25)), vec3(0.0, 1.0, 0.0), vec2(0.12, 0.62), 0.1);
    c += vec3(1.0, 0.97, 0.94) * 2.0 * panel(d, normalize(vec3(0.86, 0.42, 0.52)), vec3(0.0, 1.0, 0.0), vec2(0.2, 0.5), 0.16);
    c += vec3(1.0, 0.82, 0.64) * 3.8 * panel(d, normalize(vec3(0.62, 0.22, -0.86)), vec3(0.0, 1.0, 0.0), vec2(0.34, 0.13), 0.14);
    gl_FragColor = vec4(c, 1.0);
  }
`;
export const studioTurn = new THREE.Euler(); // the lights go round with the camera (Studio.tsx)
const rooms = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
function studio(gl: THREE.WebGLRenderer) {
  let map = rooms.get(gl);
  if (!map) {
    const scene = new THREE.Scene();
    const g = new THREE.SphereGeometry(10, 64, 32);
    const m = new THREE.ShaderMaterial({
      vertexShader: "varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: ROOM,
      side: THREE.BackSide,
    });
    scene.add(new THREE.Mesh(g, m));
    const maker = new THREE.PMREMGenerator(gl);
    map = maker.fromScene(scene, 0.01).texture;
    maker.dispose();
    [g, m].forEach((x) => x.dispose());
    rooms.set(gl, map);
  }
  return map;
}
// Put a material under those lights.
export function lit<T extends THREE.MeshStandardMaterial>(gl: THREE.WebGLRenderer, m: T, strength = 1) {
  m.envMap = studio(gl);
  m.envMapIntensity = strength;
  m.envMapRotation = studioTurn;
  return m;
}

// ---- Light escaping from under the lid as it opens, or rising from the city once the lid is away. It falls on whatever
// stands just outside: how strong it is, and how far from the middle it starts.
export const uSpill = { value: new THREE.Vector2(0, 13.8) };
// The house lights: how brightly the board and the package are lit, 1 as a product in a studio, near 0 with the city as
// the only lamp in the room. The lid and the project objects keep their own light.
export const uHouse = { value: 1 };
export function spill<T extends THREE.MeshStandardMaterial>(m: T, more?: (shader: THREE.WebGLProgramParametersWithUniforms) => void, dims = true) {
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uSpill, uHouse });
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt; varying vec3 vOut;").replace(
      "#include <project_vertex>",
      /* glsl */ `#include <project_vertex>
      {
        vec4 at = vec4(transformed, 1.0); vec3 out_ = objectNormal;
        #ifdef USE_INSTANCING
          at = instanceMatrix * at; out_ = mat3(instanceMatrix) * out_;
        #endif
        vAt = (modelMatrix * at).xyz; vOut = mat3(modelMatrix) * out_;
      }`,
    );
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec2 uSpill; uniform float uHouse; varying vec3 vAt; varying vec3 vOut;").replace(
      "#include <emissivemap_fragment>",
      /* glsl */ `#include <emissivemap_fragment>
      if (uSpill.x > 0.001) {
        vec2 q = abs(vAt.xz) - uSpill.y;
        float away = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
        vec2 inward = -sign(vAt.xz) * (q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0));
        float facing = 0.35 + 0.65 * max(0.0, dot(normalize(vOut), normalize(vec3(inward.x, 0.35, inward.y))));
        totalEmissiveRadiance += (diffuseColor.rgb + 0.02) * vec3(1.0, 0.66, 0.36) * uSpill.x * facing * smoothstep(-0.6, 0.2, away) * exp(-max(away, 0.0) * 0.36) * 1.25;
      }`,
    );
    if (dims) shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight = max(outgoingLight - totalEmissiveRadiance, 0.0) * uHouse + totalEmissiveRadiance;\n#include <opaque_fragment>");
    more?.(shader);
  };
  m.customProgramCacheKey = () => `spill${dims}${more ?? ""}`; // each addition is its own program
  return m;
}

// ---- What things are made of.
const FINISH = {
  nickel: { color: "#b8b5af", metalness: 1, roughness: 0.3 },
  steel: { color: "#d3d3d4", metalness: 1, roughness: 0.2 },
  gunmetal: { color: "#5a5b60", metalness: 1, roughness: 0.36 },
  gold: { color: "#e6c690", metalness: 1, roughness: 0.28 },
  brass: { color: "#d8ae66", metalness: 1, roughness: 0.26 },
  copper: { color: "#d2875c", metalness: 1, roughness: 0.3 },
  black: { color: "#16171a", roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25 }, // moulded, with a slight sheen
  rubber: { color: "#1b1c1f", roughness: 0.8 },
  stone: { color: "#2f2e2f", roughness: 0.46, clearcoat: 0.3, clearcoatRoughness: 0.4 },
  ceramic: { color: "#efe6d6", roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.2 },
  // clear enough to read what's behind it, with real reflections on its faces
  glass: { color: "#e6edf0", roughness: 0.03, transparent: true, opacity: 0.16, ior: 1.5, side: THREE.DoubleSide, depthWrite: false },
} satisfies Record<string, THREE.MeshPhysicalMaterialParameters>;
type Finish = keyof typeof FINISH;
export const made = (of: Finish, over: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ ...FINISH[of], ...over });

export const ease = (t: number) => t * t * (3 - 2 * t);

// Shared by every mesh that takes part in the opening: 0 is the bare, flat die, 1 the finished city. Module scope, so
// components can update it without tripping the React Compiler's immutability rules.
export const uRise = { value: 0 };
export const uTime = { value: 0 };

// Buildings come up out of the silicon in a slow wave from the centre of the die.
export const RISE_GLSL = /* glsl */ `
  uniform float uRise;
  float riseAt(vec2 p) {
    float t = clamp(uRise * 1.9 - length(p) * 0.055, 0.0, 1.0);
    return max(t * t * (3.0 - 2.0 * t), 0.0008);
  }
`;
