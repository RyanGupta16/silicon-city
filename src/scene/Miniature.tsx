"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { buildCity } from "./architecture";
import { lidGeometry, passives, ringGeometry, SUBSTRATE, substrateGeometry } from "./chip";
import { cityMaterial } from "./cityMaterial";
import { turned } from "./forms";
import { turnTable } from "./Exhibits";
import { ease, lit, made, uRise } from "./materials";
import { lidMaterial } from "./Package";
import { DIE_SIZE, EXHIBIT_SCALE, SITE, type Plan } from "./plan";
import { prefersReducedMotion, rigState } from "./stations";

// This site's own object, on its own square: the processor, 13 times smaller, with the same city in it. Its lid opens
// and the city rises again as you arrive.

const SPAN = 2.7; // across, before EXHIBIT_SCALE

export default function Miniature({ plan, ground }: { plan: Plan; ground: THREE.BufferGeometry }) {
  const still = useMemo(() => prefersReducedMotion(), []);
  const gl = useThree((s) => s.gl);
  const kit = useMemo(() => {
    const look = { uRise: { value: 1 }, uDetail: { value: 1 }, uNight: { value: 1 }, uInverse: { value: new THREE.Matrix4() } };
    const walls = cityMaterial(look);
    const board = lit(gl, made("black", { color: "#1d2422", roughness: 0.4 }));
    const [nickel, steel, stone, clay] = [lit(gl, made("nickel", { color: "#6d6a66", roughness: 0.42 }), 0.7), lit(gl, made("steel"), 0.7), lit(gl, made("stone"), 0.7), lit(gl, made("ceramic", { color: "#8d7458", roughness: 0.6 }))];
    const p = plan.plazas[SITE];
    const root = new THREE.Group();
    root.position.set(p.x, 0, p.z);
    root.rotation.y = Math.PI / 2 - p.heading;
    root.scale.setScalar(EXHIBIT_SCALE);
    const own: THREE.BufferGeometry[] = [];
    const part = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D, shadow = true) => {
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = mesh.receiveShadow = shadow;
      mesh.frustumCulled = false;
      mesh.raycast = () => {};
      to.add(mesh);
      if (g !== ground) own.push(g);
      return mesh;
    };
    const head = new THREE.Group(); // tipped toward the visitor
    head.position.set(0, 1.7, 0.1); // on the stand that comes with the other objects (scripts/models)
    head.rotation.x = 0.66;
    root.add(head);
    part(turned([[0.3, -0.24], [0.52, -0.2], [0.56, -0.14], [0.56, -0.08], [0, -0.08]], 48), steel, head);
    const chip = new THREE.Group(); // turns slowly on the stand
    chip.scale.setScalar(SPAN / SUBSTRATE);
    head.add(chip);
    const small = passives();
    part(substrateGeometry(), board, chip);
    part(ringGeometry(), nickel, chip);
    part(mergeGeometries([small.body]), clay, chip, false);
    part(small.ends, steel, chip, false);
    part(new THREE.BoxGeometry(DIE_SIZE, 0.3, DIE_SIZE).translate(0, -0.15, 0), stone, chip, false);
    for (const g of [buildCity(plan, true), ground]) part(g, walls, chip, false);
    const cover = lidMaterial(gl, 0.28);
    const lid = part(lidGeometry(), cover, chip);
    small.body.dispose();
    return { root, chip, lid, look, trash: [walls, board, nickel, steel, stone, clay, cover, ...own] };
  }, [plan, ground, gl]);

  useLayoutEffect(() => () => kit.trash.forEach((x) => x.dispose()), [kit]);
  useFrame(({ camera }, dt) => drive(kit, camera, Math.min(dt, 0.05), still));
  return <primitive object={kit.root} />;
}

type Kit = { root: THREE.Group; chip: THREE.Group; lid: THREE.Object3D; look: { uRise: { value: number }; uInverse: { value: THREE.Matrix4 } } };
function drive({ root, chip, lid, look }: Kit, camera: THREE.Camera, dt: number, still: boolean) {
  turnTable(root, camera, dt);
  root.visible = uRise.value > 0.02;
  root.scale.y = EXHIBIT_SCALE * ease(Math.min(1, uRise.value));
  const near = rigState.approach[SITE];
  if (!still) chip.rotation.y += dt * 0.1;
  // closed as you set out for it, open by the time you're there
  const open = still || near <= 0 ? 1 : near < 0.3 ? 1 - ease(near / 0.3) : ease(Math.min(1, (near - 0.3) / 0.62));
  look.uRise.value = Math.max(0, open * 1.25 - 0.25);
  lid.position.set(0, open * 15.5, -open * 3.5);
  lid.rotation.set(-open * 0.16, 0, 0);
  look.uInverse.value.copy(chip.matrixWorld).invert();
}
