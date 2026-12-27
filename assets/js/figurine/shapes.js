/* Geometry helpers. Everything the builder is made of comes from these few shapes; there are no model files. */
import { BufferGeometry, BufferAttribute, CatmullRomCurve3, Vector3, Color, Matrix4 } from '../../vendor/three/three.subset.min.js';

/* Builds a (cols x rows) sheet of points. fn(u, v) returns [x, y, z], u and v run 0..1. */
export function sheet(cols, rows, fn, normalAt) {
  const w = cols + 1, count = w * (rows + 1), pos = new Float32Array(count * 3), nor = normalAt && new Float32Array(count * 3), idx = new Uint16Array(cols * rows * 6);
  for (let j = 0, o = 0; j <= rows; j++) for (let i = 0; i <= cols; i++, o += 3) {
    pos.set(fn(i / cols, j / rows), o);
    if (nor) nor.set(normalAt(i / cols, j / rows), o);
  }
  for (let j = 0, o = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
    idx[o++] = a; idx[o++] = b; idx[o++] = d; idx[o++] = a; idx[o++] = d; idx[o++] = c;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setIndex(new BufferAttribute(idx, 1));
  if (nor) g.setAttribute('normal', new BufferAttribute(nor, 3)); else g.computeVertexNormals();
  return g;
}

/* A pebble: a ball pushed towards a box. n = 2 is a ball, higher is squarer. taper > 0 makes it heavier at the bottom.
   lon 0 faces the viewer and grows to the viewer's right; lat runs from the bottom (-PI/2) to the top (PI/2). */
export function pebble({ w, h, d, n = 2.5, taper = 0, at = [0, 0, 0] }) {
  const unit = (lon, lat) => {
    const c = Math.cos(lat), x = c * Math.sin(lon), y = Math.sin(lat), z = c * Math.cos(lon);
    const k = (Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n) ** (-1 / n);
    return [x * k, y * k, z * k];
  };
  const normal = (lon, lat) => {
    const [x, y, z] = unit(lon, lat), s = 1 - taper * y, p = (v) => Math.sign(v) * Math.abs(v) ** (n - 1);
    const nx = p(x) / (w * s), nz = p(z) / (d * s), ny = p(y) / h + (taper / (s * h)) * (Math.abs(x) ** n + Math.abs(z) ** n);
    const l = Math.hypot(nx, ny, nz) || 1;
    return [nx / l, ny / l, nz / l];
  };
  const point = (lon, lat, lift = 0) => {
    const [x, y, z] = unit(lon, lat), s = 1 - taper * y, m = lift ? normal(lon, lat) : [0, 0, 0];
    return [at[0] + x * w * s + m[0] * lift, at[1] + y * h + m[1] * lift, at[2] + z * d * s + m[2] * lift];
  };
  return {
    point, normal,
    solid(cols = 40, rows = 26) {
      const lon = (u) => (u * 2 - 1) * Math.PI, lat = (v) => (v - 0.5) * Math.PI;
      return sheet(cols, rows, (u, v) => point(lon(u), lat(v)), (u, v) => normal(lon(u), lat(v)));
    },
    /* A padded patch lying on the pebble: thick in the middle, tucked in along its edges. Used for cloth. */
    patch({ lon: [a, b], lat: [c, e], lift = 0.04, edge = 0.12, cols = 28, rows = 18, open = '' }) {
      const rim = (t) => { const k = Math.min(1, Math.max(0, t / edge)); return Math.sqrt(1 - (1 - k) ** 2); };
      const pad = (u, v) => Math.min(
        open.includes('x') ? 1 : rim(Math.min(u, 1 - u)),
        open.includes('b') ? rim(1 - v) : open.includes('t') ? rim(v) : rim(Math.min(v, 1 - v)));
      return sheet(cols, rows, (u, v) => point(a + (b - a) * u, c + (e - c) * v, -0.012 + (lift + 0.012) * pad(u, v)));
    }
  };
}
export const ball = (r, at) => pebble({ w: r, h: r, d: r, n: 2, at });

/* A soft tube through some points. radius may be a number or a function of 0..1 along the tube; the ends are rounded. */
export function limb(points, radius, { steps = 24, sides = 14, flat = 1, round = true } = {}) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p))), r = typeof radius === 'function' ? radius : () => radius;
  const len = curve.getLength(), rows = [], frames = curve.computeFrenetFrames(steps);
  const cap = round ? 5 : 1;
  for (let k = 0; k < cap; k++) { const a = (1 - k / cap) * Math.PI / 2; rows.push([0, -Math.sin(a), Math.cos(a)]); }
  for (let k = 0; k <= steps; k++) rows.push([k, 0, 1]);
  for (let k = 1; k <= cap; k++) { const a = k / cap * Math.PI / 2; rows.push([steps, Math.sin(a), Math.cos(a)]); }
  const p = new Vector3();
  const g = sheet(sides, rows.length - 1, (u, v) => {
    const [k, out, scale] = rows[Math.round(v * (rows.length - 1))], t = k / steps, rad = r(t), a = u * Math.PI * 2;
    curve.getPointAt(t, p);
    const N = frames.normals[k], B = frames.binormals[k], T = frames.tangents[k];
    const c = Math.cos(a) * rad * scale, s = Math.sin(a) * rad * scale * flat, o = round ? out * rad : 0;
    return [p.x + N.x * c + B.x * s + T.x * o, p.y + N.y * c + B.y * s + T.y * o, p.z + N.z * c + B.z * s + T.z * o];
  });
  g.userData.length = len;
  return weld(g);
}

/* Shares normals between points in the same place, so the seam of a closed shape does not show. */
export function weld(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, first = new Map(), sum = [], home = new Uint32Array(p.length / 3);
  const cell = (v) => Math.round(v * 2000) + 16384;      // three 15-bit cells packed into one number
  for (let i = 0; i < home.length; i++) {
    const o = i * 3, key = (cell(p[o]) * 32768 + cell(p[o + 1])) * 32768 + cell(p[o + 2]);
    let k = first.get(key);
    if (k === undefined) { k = sum.length; first.set(key, k); sum.push(0, 0, 0); }
    sum[k] += n[o]; sum[k + 1] += n[o + 1]; sum[k + 2] += n[o + 2]; home[i] = k;
  }
  for (let i = 0; i < home.length; i++) {
    const k = home[i], l = Math.hypot(sum[k], sum[k + 1], sum[k + 2]) || 1;
    n[i * 3] = sum[k] / l; n[i * 3 + 1] = sum[k + 1] / l; n[i * 3 + 2] = sum[k + 2] / l;
  }
  return g;
}

export const move = (g, x = 0, y = 0, z = 0) => g.applyMatrix4(new Matrix4().makeTranslation(x, y, z));
export const turn = (g, x = 0, y = 0, z = 0) => {
  if (x) g.applyMatrix4(new Matrix4().makeRotationX(x));
  if (y) g.applyMatrix4(new Matrix4().makeRotationY(y));
  if (z) g.applyMatrix4(new Matrix4().makeRotationZ(z));
  return g;
};

/* Paints a geometry. Colour is a hex string, or a function of the triangle's centre (crisp edges, like masking tape). */
const pots = new Map();
const pot = (hex) => { let c = pots.get(hex); if (!c) { const k = new Color(hex); pots.set(hex, c = [k.r, k.g, k.b]); } return c; };
export function paint(g, colour) {
  const out = g.index ? g.toNonIndexed() : g;
  if (out !== g) g.dispose();
  const p = out.attributes.position.array, c = new Float32Array(p.length), plain = typeof colour === 'string' && pot(colour);
  for (let o = 0; o < p.length; o += 9) {
    const k = plain || pot(colour((p[o] + p[o + 3] + p[o + 6]) / 3, (p[o + 1] + p[o + 4] + p[o + 7]) / 3, (p[o + 2] + p[o + 5] + p[o + 8]) / 3));
    c[o] = c[o + 3] = c[o + 6] = k[0]; c[o + 1] = c[o + 4] = c[o + 7] = k[1]; c[o + 2] = c[o + 5] = c[o + 8] = k[2];
  }
  out.setAttribute('color', new BufferAttribute(c, 3));
  return out;
}

/* Colours a sheet band by band. Each row of a sheet is `cols` quads, so stripes follow the shape and never look ragged. */
export const byRow = (cols, colour) => { let tri = 0; return () => colour(Math.floor(tri++ / (cols * 2))); };

/* Blushes part of a painted geometry towards another colour, with a soft edge. */
export function blush(g, centre, radius, colour, strength = 0.8) {
  const p = g.attributes.position, c = g.attributes.color, to = new Color(colour);
  for (let i = 0; i < p.count; i++) {
    const t = Math.hypot(p.getX(i) - centre[0], p.getY(i) - centre[1], p.getZ(i) - centre[2]) / radius;
    if (t >= 1) continue;
    const k = strength * (1 - t * t) ** 2;
    c.setXYZ(i, c.getX(i) + (to.r - c.getX(i)) * k, c.getY(i) + (to.g - c.getY(i)) * k, c.getZ(i) + (to.b - c.getZ(i)) * k);
  }
  return g;
}

/* Joins painted pieces into one mesh, so each moving part costs one draw call per finish. */
export function fuse(parts) {
  const g = new BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3]]) {
    const all = new Float32Array(parts.reduce((n, q) => n + q.attributes[name].array.length, 0));
    let o = 0;
    for (const q of parts) { all.set(q.attributes[name].array, o); o += q.attributes[name].array.length; }
    g.setAttribute(name, new BufferAttribute(all, size));
  }
  parts.forEach((q) => q.dispose());
  return g;
}
