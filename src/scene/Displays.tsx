"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ease, lit, made, uRise } from "./materials";
import { EXHIBIT_SCALE, type Plan } from "./plan";
import { drawScreen, SIZE, viewAt } from "./screens";
import { isWide, prefersReducedMotion, rigState } from "./stations";

// A display stands behind each object on a single mast and fills in as the object is assembled (drawn by screens.ts).
// Only the one you're visiting is out, so none blocks the camera, and it turns on its mast to face you. Stay a few
// seconds and the display goes on to how the project works.

const SCREEN = { w: 5.3, h: 2.98, y: 4.86, z: -2.1 };

type Site = { g: CanvasRenderingContext2D; texture: THREE.CanvasTexture; group: THREE.Group; stand: THREE.Group; panel: THREE.Object3D; mast: THREE.Object3D; t: number; at: number; since: number; view: number };

export default function Displays({ plan, onEnter }: { plan: Plan; onEnter?: (district: number) => void }) {
  const gl = useThree((s) => s.gl);
  const still = useMemo(() => prefersReducedMotion(), []);
  const { sites, trash } = useMemo(() => {
    const metal = lit(gl, made("gunmetal", { color: "#77787c", roughness: 0.3 }));
    const glass = made("black");
    const body = new RoundedBoxGeometry(SCREEN.w + 0.09, SCREEN.h + 0.09, 0.09, 3, 0.04);
    const face = new THREE.PlaneGeometry(SCREEN.w + 0.05, SCREEN.h + 0.05);
    const pane = new THREE.PlaneGeometry(SCREEN.w - 0.06, SCREEN.h - 0.06);
    const blade = new RoundedBoxGeometry(0.34, 1, 0.09, 2, 0.03).translate(0, 0.5, 0);
    const base = new THREE.CylinderGeometry(0.62, 0.66, 0.07, 48);
    const trash: { dispose(): void }[] = [metal, glass, body, face, pane, blade, base];
    const sites = plan.plazas.map((l): Site => {
      const canvas = document.createElement("canvas");
      Object.assign(canvas, SIZE);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      const shown = new THREE.MeshBasicMaterial({ map: texture });
      trash.push(texture, shown);
      const panel = new THREE.Group();
      panel.position.set(0, SCREEN.y, 0);
      panel.rotation.x = 0.1; // tipped down toward the viewer
      const shell = new THREE.Mesh(body, metal);
      const front = new THREE.Mesh(face, glass);
      const picture = new THREE.Mesh(pane, shown);
      front.position.z = 0.0465;
      picture.position.z = 0.05;
      shell.castShadow = true;
      panel.add(shell, front, picture);
      const group = new THREE.Group();
      group.position.set(l.x, 0, l.z);
      group.rotation.y = Math.PI / 2 - l.heading;
      group.scale.setScalar(EXHIBIT_SCALE);
      const stand = new THREE.Group();
      stand.position.z = SCREEN.z;
      stand.add(panel);
      group.add(stand);
      const mast = new THREE.Mesh(blade, metal);
      mast.position.set(0, 0.06, -0.27); // clear of the panel, whose foot leans back
      const foot = new THREE.Mesh(base, metal);
      foot.position.set(0, 0.06, -0.27);
      stand.add(mast, foot);
      return { g: canvas.getContext("2d")!, texture, group, stand, panel, mast, t: -1, at: 0, since: 0, view: 0 };
    });
    return { sites, trash };
  }, [plan, gl]);

  useLayoutEffect(() => {
    let live = true;
    document.fonts.ready.then(() => live && sites.forEach((x) => (x.t = -1))); // redraw once the typeface is in
    return () => {
      live = false;
      trash.forEach((x) => x.dispose());
    };
  }, [sites, trash]);

  useFrame(({ clock, camera }) => {
    face(sites, camera);
    paint(sites, clock.elapsedTime, still);
  });

  return (
    <>
      {sites.map((s, i) => (
        <primitive
          key={i}
          object={s.group}
          onClick={(e: { stopPropagation(): void }) => {
            e.stopPropagation();
            onEnter?.(plan.plazas[i].district);
          }}
        />
      ))}
    </>
  );
}

function face(sites: Site[], camera: THREE.Camera) {
  for (const { group, stand } of sites) {
    const a = Math.atan2(camera.position.x - group.position.x, camera.position.z - group.position.z) - group.rotation.y;
    stand.rotation.y = THREE.MathUtils.clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.25, 1.25);
  }
}

// At most one canvas is uploaded per frame: a display that changed, or the one on show, 12 to 30 times a second.
let turn = 0;
function paint(sites: Site[], now: number, still: boolean) {
  sites.forEach((s, i) => {
    // the screen opens from its middle like a blind, then stands still
    const open = ease(Math.min(uRise.value, rigState.display[i]));
    s.group.visible = open > 0.004;
    s.panel.scale.y = Math.max(0.004, open);
    s.texture.repeat.y = open;
    s.texture.offset.y = (1 - open) / 2;
    s.mast.scale.y = Math.max(0.01, Math.min(1, open * 1.6)) * SCREEN.y;
  });
  const tight = !isWide();
  for (let k = 0; k < sites.length; k++) {
    const i = (turn + k) % sites.length;
    const s = sites[i];
    const near = rigState.approach[i];
    const t = still || near <= 0 ? 1 : Math.min(1, Math.max(0, (near - 0.48) / 0.46));
    if (still || near <= 0 || t < 1) s.since = 0;
    else s.since ||= now;
    const stay = s.since && now - s.since;
    const { view, veil } = viewAt(stay);
    const live = !still && near > 0.35 && now - s.at > (veil ? 1 / 30 : 1 / 12);
    const moved = Math.abs(t - s.t) > 0.004 && (s.t < 0 || now - s.at > 1 / 20);
    if (!moved && !live && view === s.view) continue;
    drawScreen(s.g, i, t, still ? 2.2 : now, stay, tight);
    s.view = view;
    s.texture.needsUpdate = true;
    s.t = t;
    s.at = now;
    turn = i + 1;
    return;
  }
}
