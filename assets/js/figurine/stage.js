/* The little set the builder stands on: camera, lights, backdrop and renderer. */
import {
  Scene, Group, Mesh, PerspectiveCamera, WebGLRenderer, MeshStandardMaterial, HemisphereLight, DirectionalLight,
  PCFShadowMap, NeutralToneMapping, TorusGeometry, CylinderGeometry, Vector3
} from '../../vendor/three/three.subset.min.js';
import { sheet, paint, blush, fuse, move, turn, ball } from './shapes.js';
import { makeBuilder } from './builder.js';

const FOV = 25, FLOOR = '#fbcdd0', LOOK = new Vector3(0, 1.72, 0), FROM = new Vector3(0, 2.25, 11.2);

export async function makeStage(canvas, context, pause) {
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;

  const scene = new Scene(), camera = new PerspectiveCamera(FOV, 0.8, 4, 24);
  camera.position.copy(FROM); camera.lookAt(LOOK);

  const set = makeSet(); scene.add(set.group);
  const builder = await makeBuilder(pause); scene.add(builder.root);

  scene.add(new HemisphereLight('#fff6ea', '#efc0b2', 2.1));
  const key = new DirectionalLight('#fff0d8', 2.7);
  key.position.set(-3.4, 6.2, 5.6); key.target.position.set(0, 1.4, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 3.5; key.shadow.normalBias = 0.02; key.shadow.bias = -0.0006; key.shadow.intensity = 0.6;
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3.4, bottom: -3, near: 2, far: 15 });
  const rim = new DirectionalLight('#ffc9d2', 1.5); rim.position.set(4.5, 3.6, -2.6);
  scene.add(key, key.target, rim);

  const spot = new Vector3();
  return {
    builder,
    size(w, h, ratio) {
      if (!(w > 0 && h > 0)) return false;
      renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
      // keep the full width of the figure in view if the frame is ever narrower than 4:5
      camera.aspect = w / h;
      camera.fov = 2 * Math.atan(Math.tan(FOV * Math.PI / 360) * Math.max(1, 0.8 / camera.aspect)) * 180 / Math.PI;
      camera.updateProjectionMatrix();
      return true;
    },
    /* Compiles the shaders without blocking the page. */
    ready() { return renderer.compileAsync(scene, camera); },
    render(pose) { builder.pose(pose); renderer.render(scene, camera); },
    /* Where the face is inside the canvas, 0..1 from the top left. Uses the neck, so it does not chase its own head. */
    face() { spot.set(0, 2.5, 0.4).project(camera); return { x: (spot.x + 1) / 2, y: (1 - spot.y) / 2 }; },
    dispose() { builder.dispose(); set.dispose(); key.shadow.map?.dispose(); renderer.dispose(); }
  };
}

/* A curved backdrop, a pale moon behind the head, and two orbits with a planet on each. */
function makeSet() {
  const group = new Group(), floorY = -0.3, wallZ = -2.4, bend = 0.7;
  const path = (t) => {                                 // front edge of the floor, up and over the bend, to the top of the wall
    if (t < 0.4) return [floorY, 6 - (6 - wallZ - bend) * (t / 0.4)];
    if (t < 0.7) { const a = (t - 0.4) / 0.3 * Math.PI / 2; return [floorY + bend - bend * Math.cos(a), wallZ + bend - bend * Math.sin(a)]; }
    return [floorY + bend + (t - 0.7) / 0.3 * 8, wallZ];
  };
  const matte = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const sweep = new Mesh(paint(sheet(2, 60, (u, v) => { const [y, z] = path(v); return [(u - 0.5) * 16, y, z]; }), FLOOR), matte);
  sweep.receiveShadow = true;

  // the soft dark patch where the plinth meets the floor
  const patch = blush(paint(sheet(72, 14, (u, v) => { const a = u * Math.PI * 2, r = 1.95 - v * 0.75; return [r * Math.sin(a), floorY + 0.004, r * Math.cos(a)]; }), FLOOR), [0, floorY, 0], 1.9, '#5e2238', 1.6);
  const contact = new Mesh(patch, matte); contact.receiveShadow = true;

  const cx = 0, cy = 2.42, z = wallZ + 0.03, parts = [];
  parts.push(paint(move(turn(new CylinderGeometry(1.3, 1.3, 0.04, 72), Math.PI / 2), cx, cy, z), '#fbf0dc'));
  for (const [r, a, size, colour] of [[1.62, 2.45, 0.09, '#1f7a70'], [2.02, 0.62, 0.13, '#c22f45']]) {
    parts.push(paint(move(new TorusGeometry(r, 0.013, 6, 110), cx, cy, z), '#2b1a2e'));
    parts.push(paint(ball(size, [cx + r * Math.cos(a), cy + r * Math.sin(a), z + 0.05]).solid(22, 14), colour));
  }
  const sky = new Mesh(fuse(parts), matte); sky.receiveShadow = true;
  group.add(sweep, contact, sky);
  return { group, dispose() { sweep.geometry.dispose(); patch.dispose(); sky.geometry.dispose(); matte.dispose(); } };
}
