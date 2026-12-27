/* The curious builder: a painted wooden toy, assembled from the shapes in shapes.js.
   Units are arbitrary; the plinth top is y = 0 and the figure is about 3.8 tall with its antenna. */
import {
  Group, Mesh, MeshStandardMaterial, CylinderGeometry, LatheGeometry, TorusGeometry, ExtrudeGeometry, Shape, Vector2
} from '../../vendor/three/three.subset.min.js';
import { pebble, ball, limb, sheet, weld, paint, byRow, fuse, move, turn } from './shapes.js';

export const COLOURS = {
  wood: '#e9b27c', woodDark: '#c98a52', blush: '#ec8060', ink: '#2b1a2e', hair: '#4b2540', smile: '#5a2a2c', iris: '#7a4a24',
  suit: '#1f7a70', suitDark: '#155a54', red: '#c22f45', redDark: '#8f1f36', mustard: '#f3b92f', mustardDark: '#cf9218',
  cream: '#fbf0dc', stripe: '#54294a', steel: '#b4bccd', white: '#fffaf0'
};
const C = COLOURS;

/* pause() is awaited between parts, so a slow phone can keep scrolling while this is built. */
export async function makeBuilder(pause = async () => {}) {
  const finishes = {
    paint: new MeshStandardMaterial({ vertexColors: true, roughness: 0.58 }),
    gloss: new MeshStandardMaterial({ vertexColors: true, roughness: 0.12 }),
    metal: new MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.5 })
  };
  /* A part is one moving joint: a Group holding at most one mesh per finish. */
  const part = (parent, at = [0, 0, 0]) => {
    const g = new Group(), bins = {};
    g.position.set(...at); parent?.add(g);
    g.put = (geo, colour, finish = 'paint') => { (bins[finish] ||= []).push(geo.attributes.color ? geo : paint(geo, colour)); return g; };
    g.done = () => {
      for (const [finish, list] of Object.entries(bins)) {
        const m = new Mesh(fuse(list), finishes[finish]);
        m.castShadow = m.receiveShadow = true; g.add(m);
      }
      return g;
    };
    return g;
  };

  const root = part(null);

  /* ---- plinth, boots and legs: never move ---- */
  root.put(new LatheGeometry([[0, -0.3], [1.3, -0.3], [1.34, -0.27], [1.34, -0.2], [1.3, -0.17], [1.24, -0.17], [1.24, -0.04], [1.2, 0], [0, 0]].map((p) => new Vector2(...p)), 64),
    (x, y, z) => y > -0.01 ? C.cream : y > -0.171 && Math.hypot(x, z) < 1.25 ? C.mustard : C.ink);
  for (const s of [-1, 1]) {
    const boot = (o) => turn(pebble(o).solid(24, 14), 0, s * 0.3, 0);
    root.put(move(boot({ w: 0.21, h: 0.19, d: 0.33, n: 2.6, taper: 0.12, at: [0, 0.22, 0.1] }), s * 0.27, 0, 0), C.ink);
    root.put(move(boot({ w: 0.235, h: 0.06, d: 0.36, n: 3, at: [0, 0.06, 0.1] }), s * 0.27, 0, 0), C.cream);
    root.put(limb([[s * 0.24, 0.98, 0], [s * 0.25, 0.66, 0.01], [s * 0.26, 0.4, 0.01]], (t) => 0.205 - 0.02 * t, { steps: 10, sides: 20 }), C.suit);
    root.put(move(turn(new TorusGeometry(0.17, 0.055, 10, 24), Math.PI / 2), s * 0.26, 0.42, 0.01), C.cream);
  }
  // one spare nut, left on the plinth
  root.put(move(nut(0.1, 0.075), -0.8, 0.04, 0.55), C.steel, 'metal');
  root.done();

  await pause();

  /* ---- body: pivots at the hips ---- */
  const body = part(root, [0, 0.84, 0]);
  const trunk = pebble({ w: 0.5, h: 0.58, d: 0.4, n: 2.4, taper: 0.13, at: [0, 0.42, 0] });
  body.put(paint(trunk.solid(40, 45), byRow(40, (row) => Math.floor(row / 2.5) % 2 ? C.stripe : C.cream)));
  body.put(trunk.patch({ lon: [-Math.PI, Math.PI], lat: [-1.5, 0.0], lift: 0.05, edge: 0.05, cols: 44, rows: 18, open: 'xt' }), C.suit);
  body.put(trunk.patch({ lon: [-0.74, 0.74], lat: [-0.25, 0.64], lift: 0.065, edge: 0.1, cols: 24, open: 't' }), C.suit);
  body.put(trunk.patch({ lon: [-0.4, 0.4], lat: [-0.16, 0.24], lift: 0.1, edge: 0.13, cols: 20, rows: 14 }), C.suitDark);
  // pencil in the bib pocket
  const pencil = part(body, [0.17, 0.52, 0.465]);
  pencil.put(new CylinderGeometry(0.032, 0.032, 0.26, 6), C.red);
  pencil.put(move(new CylinderGeometry(0.004, 0.032, 0.08, 6, 4), 0, 0.17, 0), (x, y) => y > 0.17 ? C.ink : C.cream);
  pencil.rotation.set(-0.16, 0, -0.14); pencil.done();
  for (const s of [-1, 1]) {
    const on = (lon, lat, lift = 0.035) => trunk.point(s * lon, lat, lift);
    body.put(limb([on(0.56, 0.56, 0.05), on(0.62, 0.82), on(0.8, 1.08), on(1.57, 1.16), on(2.3, 1.0), on(2.6, 0.5), on(2.75, 0)], 0.055, { flat: 0.6, steps: 20, sides: 8 }), C.suit);
    const [bx, by, bz] = on(0.56, 0.5, 0.085);
    body.put(move(turn(pebble({ w: 0.062, h: 0.075, d: 0.022, n: 4 }).solid(20, 14), -0.1, s * 0.5), bx, by, bz), C.cream);
  }
  // neckerchief: a rolled collar, a knot and two tails
  body.put(turn(move(turn(new TorusGeometry(0.29, 0.085, 14, 40), Math.PI / 2), 0, 0.98, 0.02), 0.06), C.red);
  body.put(pebble({ w: 0.075, h: 0.07, d: 0.06, at: [0, 0.89, 0.37] }).solid(18, 12), C.red);
  for (const s of [-1, 1]) body.put(limb([[s * 0.02, 0.88, 0.4], [s * 0.055, 0.82, 0.45], [s * 0.085, 0.755, 0.465]], (t) => 0.03 + 0.03 * t, { flat: 0.45, steps: 10, sides: 10 }), C.red);

  await pause();

  /* ---- arms: pivot at the shoulders ---- */
  const sleeve = (pts, a, b) => {
    return paint(limb(pts, (t) => a + (b - a) * t, { steps: 36, sides: 16 }), byRow(16, (row) => Math.floor(row / 4.2) % 2 ? C.stripe : C.cream));
  };
  const armL = part(body, [-0.47, 0.76, 0]);          // viewer's left: the spanner
  armL.put(sleeve([[0.04, 0.02, 0], [-0.2, -0.14, 0.03], [-0.36, -0.36, 0.14], [-0.4, -0.5, 0.26]], 0.165, 0.12));
  armL.put(move(turn(new TorusGeometry(0.1, 0.045, 12, 24), 1.1, -0.1), -0.405, -0.51, 0.28), C.cream);
  armL.put(pebble({ w: 0.14, h: 0.13, d: 0.15, n: 2.3, at: [-0.41, -0.58, 0.36] }).solid(20, 14), C.wood);
  armL.put(limb([[-0.33, -0.55, 0.42], [-0.35, -0.48, 0.49], [-0.42, -0.46, 0.51]], 0.05, { steps: 10, sides: 10 }), C.wood);
  const tool = part(armL, [-0.44, -0.53, 0.4]);
  tool.put(spanner(), C.steel, 'metal'); tool.rotation.set(-0.12, 0.25, 0.34); tool.done();
  armL.done();

  const armR = part(body, [0.47, 0.76, 0]);           // viewer's right: the star
  armR.put(sleeve([[-0.04, 0.02, 0], [0.22, -0.16, 0.06], [0.5, -0.2, 0.2], [0.72, 0, 0.3]], 0.165, 0.12));
  armR.put(move(turn(new TorusGeometry(0.1, 0.045, 12, 24), 1.05, 0.55), 0.735, 0.02, 0.31), C.cream);
  armR.put(pebble({ w: 0.15, h: 0.12, d: 0.15, n: 2.3, at: [0.78, 0.1, 0.33] }).solid(20, 14), C.wood);
  armR.put(limb([[0.7, 0.12, 0.44], [0.74, 0.2, 0.49], [0.82, 0.24, 0.49]], 0.05, { steps: 10, sides: 10 }), C.wood);
  const star = part(armR, [0.84, 0.56, 0.37]);
  buildStar(star); star.rotation.set(-0.08, -0.3, -0.12); star.done();
  armR.done();
  body.done();
  await pause();

  /* ---- head: pivots at the neck ---- */
  const head = part(body, [0, 0.95, 0]);
  const skull = pebble({ w: 0.77, h: 0.66, d: 0.68, n: 2.45, taper: 0.07, at: [0, 0.64, 0.03] });
  head.put(skull.solid(56, 38), C.wood);
  // cheeks: two round dabs of paint that follow the curve of the face
  for (const s of [-1, 1]) head.put(sheet(36, 4, (u, v) => {
    const a = u * Math.PI * 2, r = 0.155 * v; return skull.point(s * 0.72 + r * 1.15 * Math.sin(a), -0.25 + r * Math.cos(a), 0.007 - 0.006 * v);
  }), C.blush);
  for (const s of [-1, 1]) {
    head.put(pebble({ w: 0.09, h: 0.15, d: 0.12, n: 2.2, at: [s * 0.79, 0.56, 0.06] }).solid(20, 14), C.wood);
    head.put(pebble({ w: 0.05, h: 0.085, d: 0.07, n: 2, at: [s * 0.845, 0.56, 0.09] }).solid(16, 12), C.woodDark);
  }
  head.put(ball(0.066, skull.point(0, -0.13, 0.02)).solid(20, 14), C.woodDark);
  // a smile that is slightly higher on one side
  head.put(limb([-1, -0.5, 0, 0.5, 1].map((t) => skull.point(t * 0.27, -0.44 + 0.115 * t * t + 0.02 * t, 0.004)), 0.021, { steps: 16, sides: 8 }), C.smile);
  // curls puffing out from under the cap on both sides, and one loose at the front
  head.put(skull.patch({ lon: [1.5, Math.PI * 2 - 1.5], lat: [-0.35, 0.75], lift: 0.09, edge: 0.16, cols: 30, rows: 16 }), C.hair);
  for (const s of [-1, 1]) for (const [x, y, z, r] of [[0.74, 0.92, 0.1, 0.16], [0.86, 0.8, -0.08, 0.18], [0.86, 0.58, -0.2, 0.17], [0.74, 0.4, -0.26, 0.15], [0.68, 1.0, -0.2, 0.2]])
    head.put(ball(r, [s * x, y, z]).solid(14, 9), C.hair);
  for (const [x, y, z, r] of [[-0.075, 1.04, 0.62, 0.075], [0.035, 1.02, 0.64, 0.085], [-0.02, 0.965, 0.665, 0.05]]) head.put(ball(r, [x, y, z]).solid(12, 8), C.hair);
  head.done();

  await pause();

  /* cap: its own part so it can sit at a tilt; it never moves on the head */
  const cap = part(head, [0, 1.04, -0.02]);
  const dome = pebble({ w: 0.81, h: 0.47, d: 0.75, n: 2.3 });
  cap.put(dome.patch({ lon: [-Math.PI, Math.PI], lat: [0, Math.PI / 2 - 0.001], lift: 0, edge: 0.001, cols: 48, rows: 16, open: 'x' }), C.mustard);
  cap.put(sheet(48, 2, (u, v) => { const [x, y, z] = dome.point(-u * Math.PI * 2, 0); return [x * (1 - v * 0.45), y - 0.012, z * (1 - v * 0.45)]; }), C.mustardDark);   // lining, seen when the head tips back
  for (let k = 0; k < 6; k++) {                        // stitched seams
    const lon = Math.PI / 6 + k * Math.PI / 3;
    cap.put(limb([0.1, 0.4, 0.8, 1.2, 1.5].map((lat) => dome.point(lon, lat, -0.006)), 0.016, { steps: 12, sides: 6 }), C.mustardDark);
  }
  const rim = [...Array(41)].map((_, i) => dome.point(Math.PI + i / 40 * Math.PI * 2, 0, -0.01));
  cap.put(limb(rim, 0.055, { steps: 48, sides: 8, round: false }), C.mustardDark);
  cap.put(visor(dome), C.cream);
  cap.put(plusMinus(dome), C.ink);
  cap.put(pebble({ w: 0.11, h: 0.045, d: 0.11, n: 2.2, at: [0, 0.47, 0] }).solid(20, 10), C.red);
  cap.rotation.set(-0.17, 0, 0.035); cap.done();

  /* the error bar: a measurement and its uncertainty */
  const antenna = part(cap, [0, 0.49, 0]);
  antenna.put(limb([[0, 0, 0], [0, 0.32, 0], [0, 0.62, 0]], 0.026, { steps: 4, sides: 12 }), C.ink);
  for (const y of [0.06, 0.62]) antenna.put(limb([[-0.15, y, 0], [0, y, 0], [0.15, y, 0]], 0.032, { steps: 4, sides: 12 }), C.ink);
  antenna.put(ball(0.09, [0, 0.34, 0]).solid(26, 18), C.red, 'gloss');
  antenna.rotation.x = 0.17; antenna.done();

  await pause();

  /* ---- eyes: real eyeballs, set into the head ---- */
  const eyes = [], lids = [], brows = [], glints = [];
  for (const s of [-1, 1]) {
    const at = [s * 0.275, 0.7, 0.51], R = 0.205;
    const eye = part(head, at);
    const cup = (r, a, colour) => eye.put(turn(sheet(40, 6, (u, v) => {
      const t = (1 - v) * a, l = u * Math.PI * 2; return [r * Math.sin(t) * Math.cos(l), r * Math.cos(t), -r * Math.sin(t) * Math.sin(l)];
    }), Math.PI / 2), colour, 'gloss');
    eye.put(ball(R).solid(28, 18), C.white, 'gloss');
    cup(R * 1.014, 0.66, C.iris); cup(R * 1.03, 0.48, '#150b18');
    eye.done(); eyes.push(eye);
    // the light catches the same spot whichever way the eye turns
    const glint = part(head, at);
    glint.put(ball(0.032, [-0.06, 0.075, R * 0.905]).solid(14, 10), '#ffffff', 'gloss');
    glint.done(); glint.children[0].castShadow = false; glints.push(glint);
    const lid = part(head, at);
    lid.put(sheet(28, 10, (u, v) => { const t = (1 - v) * Math.PI / 2, l = u * Math.PI * 2, r = R * 1.07; return [r * Math.sin(t) * Math.cos(l), r * Math.cos(t), -r * Math.sin(t) * Math.sin(l)]; }), C.woodDark);
    lid.done(); lids.push(lid);
    const brow = part(head, [s * 0.285, 0.955, 0.665]);
    brow.put(limb([[-0.12, -0.02, -0.03], [-0.02, 0.025, 0], [0.12, -0.015, -0.035]].map(([x, y, z]) => [x * s, y, z]), (t) => 0.028 - 0.01 * t, { steps: 10, sides: 8 }), C.hair);
    brow.rotation.z = s * -0.05; brow.done(); brows.push(brow);
  }

  const home = { bodyY: body.position.y, armL: armL.rotation.z, armR: armR.rotation.z, browY: brows[0].position.y, starZ: star.rotation.z };

  /* Puts the figure into a pose from motion.js. */
  function pose(p) {
    body.rotation.set(-p.bodyPitch, p.bodyYaw, p.bodyRoll + p.sway * 0.012);
    body.scale.set(1 - p.breath * 0.004, 1 + p.breath * 0.009, 1 + p.breath * 0.008);
    head.rotation.set(-p.headPitch, p.headYaw, p.headRoll - p.sway * 0.01, 'YXZ');
    // shoulders give a little against the turn, and rise with the breath
    armL.rotation.set(p.bodyPitch * 0.8, -p.bodyYaw * 0.4, home.armL - p.breath * 0.012 - p.bodyYaw * 0.18);
    armR.rotation.set(p.bodyPitch * 0.8, -p.bodyYaw * 0.4, home.armR + p.breath * 0.016 - p.bodyYaw * 0.18);
    star.rotation.z = home.starZ + p.sway * 0.05;
    antenna.rotation.z = p.antenna;
    eyes.forEach((e) => e.rotation.set(-p.eyePitch, p.eyeYaw, 0, 'YXZ'));
    // lids ride up and down with the gaze, and close for a blink
    const open = -0.62 - p.eyePitch * 0.55, shut = 1.0;
    lids.forEach((l) => { l.rotation.x = open + (shut - open) * p.lid; });
    glints.forEach((g) => { g.visible = p.lid < 0.35; });
    brows.forEach((b, i) => { b.position.y = home.browY + p.brow * (i ? 0.05 : 0.035) - p.lid * 0.012; });
  }

  let triangles = 0, draws = 0;
  root.traverse((o) => { if (o.isMesh) { draws++; triangles += o.geometry.attributes.position.count / 3; } });
  return {
    root, pose, stats: { triangles, draws },
    dispose() { root.traverse((o) => o.isMesh && o.geometry.dispose()); Object.values(finishes).forEach((m) => m.dispose()); }
  };
}

function nut(r, h) {
  const s = new Shape();
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); }
  const hole = new Shape(); hole.absarc(0, 0, r * 0.5, 0, Math.PI * 2, true); s.holes.push(hole);
  return turn(new ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 10 }), -Math.PI / 2, 0.4);
}

function spanner() {
  // open jaw at the top, ring at the bottom
  const s = new Shape(), w = 0.052;
  s.moveTo(-w, -0.42); s.lineTo(-w, 0.42);
  s.bezierCurveTo(-0.17, 0.46, -0.2, 0.66, -0.11, 0.78);
  s.lineTo(-0.065, 0.76); s.lineTo(-0.065, 0.62); s.lineTo(0, 0.575); s.lineTo(0.065, 0.62); s.lineTo(0.065, 0.76); s.lineTo(0.11, 0.78);
  s.bezierCurveTo(0.2, 0.66, 0.17, 0.46, w, 0.42);
  s.lineTo(w, -0.42); s.absarc(0, -0.5, 0.12, 0.86, Math.PI - 0.86, true);
  const hole = new Shape(); hole.absarc(0, -0.5, 0.06, 0, Math.PI * 2, false); s.holes.push(hole);
  return move(new ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 3, curveSegments: 12 }), 0, 0, -0.02);
}

/* The visor, flipped up against the front of the cap. visorAt gives a point on it: a = angle round the cap, k = 0 at the band, 1 at the lip. */
const VISOR = { half: 0.86, tall: 0.235, thick: 0.026 };
function visorAt(dome, a, k, lift = 0) {
  const end = Math.max(0, 1 - (a / VISOR.half) ** 2) ** 0.42, [x, , z] = dome.point(a, 0), l = Math.hypot(x, z);
  const out = 0.05 + 0.1 * k * end + lift;
  return [x + x / l * out, 0.01 + VISOR.tall * end * k, z + z / l * out];
}
function visor(dome) {
  return weld(sheet(36, 16, (u, v) => {
    const t = -v * Math.PI * 2, a = (u * 2 - 1) * VISOR.half, end = Math.max(0.02, 1 - (u * 2 - 1) ** 2) ** 0.4;
    return visorAt(dome, a, 0.5 - 0.5 * Math.cos(t), -VISOR.thick * end * Math.sin(t));
  }));
}
/* A plus-minus sign painted on the visor: the builder's trade mark. */
function plusMinus(dome) {
  const bar = (a0, k0, a1, k1) => limb([0, 0.5, 1].map((t) => visorAt(dome, a0 + (a1 - a0) * t, k0 + (k1 - k0) * t, VISOR.thick * 0.9)), 0.016, { steps: 4, sides: 8 });
  return fuse([bar(-0.085, 0.66, 0.085, 0.66), bar(0, 0.43, 0, 0.88), bar(-0.085, 0.24, 0.085, 0.24)].map((g) => paint(g, C.ink)));
}

/* A star that is nearly finished: the last point is still bare wood, held on with a plate and two bolts. */
function buildStar(star) {
  const R = 0.5, r = 0.26, T = 0.17, seam = 0.255;
  const outline = (a) => {                              // rounded five-pointed star, tip at a = 0
    const k = Math.PI / 5, m = Math.abs(((a % (2 * k)) + 3 * k) % (2 * k) - k);
    const px = r * Math.cos(k), py = r * Math.sin(k), dx = R - px, sharp = (R * py) / (Math.sin(m) * dx + Math.cos(m) * py || 1);
    return 1 / ((1 / sharp) ** 7 + (1 / (R * 0.93)) ** 7) ** (1 / 7);
  };
  const side = (front) => sheet(80, 8, (u, v) => {
    const a = u * Math.PI * 2, rad = outline(a) * Math.sin(v * Math.PI / 2), z = T * Math.cos(v * Math.PI / 2) ** 0.75;
    return [Math.sin(a) * rad * (front ? 1 : -1), Math.cos(a) * rad, front ? z : -z];
  });
  const bare = (x, y) => { const c = Math.cos(1.2566), s = Math.sin(1.2566); return x * s + y * c > seam; };   // the upper right point
  const body = [side(true), side(false)].map((g) => paint(weld(g), (x, y) => bare(x, y) ? C.wood : C.mustard));
  body.forEach((g) => star.put(g));
  const at = 1.2566, along = (d, off, z) => [Math.sin(at) * d + Math.cos(at) * off, Math.cos(at) * d - Math.sin(at) * off, z];
  const plate = turn(pebble({ w: 0.034, h: 0.085, d: 0.018, n: 3.4 }).solid(18, 12), 0, 0, Math.PI / 2 - at);
  star.put(move(plate, ...along(seam - 0.005, 0, 0.142)), C.steel, 'metal');
  for (const d of [-0.05, 0.05]) star.put(ball(0.016, along(seam - 0.005 + d, 0, 0.16)).solid(12, 8), C.ink);
}
