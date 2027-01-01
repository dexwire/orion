// Clay for characters. Round shapes melt into each other and become one smooth skin that bends with the bones,
// so shoulders, elbows and knees have no seams. Clothes are further layers over the same body.
import * as THREE from 'three';
import { smooth } from './noise.js';
import { DETAILED } from './look.js';
import { surfaced, surfaceOf } from './surface.js';

/** What a surface is made of. The pattern comes from surface.js, or in the plain look from the material below. */
export const GRAIN = { skin: 0, scales: 1, cloth: 2, leather: 3, hair: 4, linen: 5, gold: 6, steel: 7, bark: 8, bone: 9, stone: 10, wrap: 11, jelly: 12, straw: 13 };

const len = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z); // much faster than Math.hypot
/** Joins two shapes with a soft fillet of about k. */
const melt = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
/** Distance to a box, 0 inside. box: six numbers, from and to for x, y and z. */
const fromBox = (box, x, y, z) => {
  const a = Math.max(box[0] - x, x - box[1], 0), b = Math.max(box[2] - y, y - box[3], 0), c = Math.max(box[4] - z, z - box[5], 0);
  return Math.sqrt(a * a + b * b + c * c);
};
const swapSide = (bone) => bone.replace(/R$/, 'L');

class Layer {
  shapes = [];
  constructor(clay, options) {
    Object.assign(this, { clay, color: '#ffffff', grain: 'skin', blend: 0.05, inside: null, edge: 0.012, fine: [], paint: null }, options);
  }

  #push(shape, { color = this.color, top, blend = this.blend, cut = false, mirror = false, tuft = false } = {}) {
    const low = new THREE.Color(color);
    const add = (s) => this.shapes.push({ ...s, limits: Float64Array.from(s.box.flat()), low, high: top ? new THREE.Color(top) : null, blend, cut, tuft });
    add(shape);
    if (mirror) {
      const point = [0, 0, 0];
      add({
        of: shape.of?.map(swapSide), far: (x, y, z) => shape.far(-x, y, z),
        // Bones on the other side
        bones: (x, y, z) => shape.bones(-x, y, z).map(([b, w]) => [swapSide(b), w]),
        box: shape.box.map(([a, b], i) => (i ? [a, b] : [-b, -a])),
        point,
      });
    }
    return this;
  }

  /** An egg shape. rot turns it, in radians. */
  blob(bone, [cx, cy, cz], radii, { rot = [0, 0, 0], ...options } = {}) {
    const [rx, ry, rz] = Array.isArray(radii) ? radii : [radii, radii, radii];
    const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).elements;
    const reach = Math.max(rx, ry, rz);
    return this.#push({
      far(x, y, z) {
        x -= cx; y -= cy; z -= cz;
        const a = (x * e[0] + y * e[1] + z * e[2]) / rx, b = (x * e[4] + y * e[5] + z * e[6]) / ry, c = (x * e[8] + y * e[9] + z * e[10]) / rz;
        const k = len(a, b, c);
        const g = len(a / rx, b / ry, c / rz);
        return g > 1e-6 ? (k * (k - 1)) / g : -Math.min(rx, ry, rz);
      },
      of: [bone], bones: () => [[bone, 1]],
      box: [cx, cy, cz].map((v) => [v - reach, v + reach]),
    }, options);
  }

  /** A tapering tube through the points. bones: one for each point, or one for all. flat: squashes it along z. */
  limb(bones, points, radii0, { flat = 1, per = 4, ...options } = {}) {
    let radii = radii0;
    const names = Array.isArray(bones) ? bones : points.map(() => bones);
    if (!Array.isArray(radii)) radii = points.map(() => radii0);
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const n = (points.length - 1) * per;
    const at = (list, t) => {
      const k = Math.min(list.length - 2, Math.floor(t * (list.length - 1)));
      const f = smooth(0, 1, t * (list.length - 1) - k);
      return list[k] + (list[k + 1] - list[k]) * f;
    };
    const dots = Array.from({ length: n + 1 }, (_, i) => {
      const p = curve.getPoint(i / n);
      return [p.x, p.y, p.z, at(radii, i / n)];
    });
    // Each piece as start, direction, start radius, change of radius and 1 / length squared
    const pieces = new Float64Array(n * 9);
    for (let i = 0; i < n; i++) {
      const [x, y, z, r] = dots[i], [x1, y1, z1, r1] = dots[i + 1];
      pieces.set([x, y, z, x1 - x, y1 - y, z1 - z, r, r1 - r, 1 / ((x1 - x) ** 2 + (y1 - y) ** 2 + (z1 - z) ** 2 || 1)], i * 9);
    }
    let where = 0; // how far along the last point was
    const far = (x, y, z) => {
      let best = Infinity;
      for (let i = 0, o = 0; i < n; i++, o += 9) {
        const px = x - pieces[o], py = y - pieces[o + 1], pz = z - pieces[o + 2];
        const dx = pieces[o + 3], dy = pieces[o + 4], dz = pieces[o + 5];
        let t = (px * dx + py * dy + pz * dz) * pieces[o + 8];
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const u = px - dx * t, v = py - dy * t, w = (pz - dz * t) / flat;
        const d = Math.sqrt(u * u + v * v + w * w) - pieces[o + 6] - pieces[o + 7] * t;
        if (d < best) { best = d; where = (i + t) / n; }
      }
      return best * Math.min(1, flat);
    };
    const thick = Math.max(...radii);
    return this.#push({
      of: typeof bones === 'function' ? null : names, far,
      bones(x, y, z) {
        if (typeof bones === 'function') return bones(x, y, z);
        far(x, y, z);
        const t = where * (names.length - 1);
        const k = Math.min(names.length - 2, Math.floor(t));
        const w = smooth(0, 1, t - k);
        return names[k] === names[k + 1] ? [[names[k], 1]] : [[names[k], 1 - w], [names[k + 1], w]];
      },
      box: [0, 1, 2].map((i) => [Math.min(...dots.map((d) => d[i])) - thick, Math.max(...dots.map((d) => d[i])) + thick]),
    }, options);
  }

  /**
   * Hanging cloth: a skirt or coat tails. rows: [y, rx, rz] from top to bottom. folds: how many, and how deep at the hem.
   * hem(angle): how much shorter it is there. open(angle, y): true where there is no cloth. 0 is the front, positive to the right.
   */
  drape(rows, { bones, folds = 0, deep = 0.02, thick = 0.014, hem = () => 0, open = null, z = 0, ...options }) {
    const top = rows[0][0], bottom = rows.at(-1)[0];
    thick *= this.clay.coarse; // or it would fall through the grid
    const wide = Math.max(...rows.map((r) => Math.max(r[1], r[2]))) + deep + thick;
    return this.#push({
      far(x, y, z0) {
        z0 -= z;
        const angle = Math.atan2(x, -z0);
        let k = 0;
        while (k < rows.length - 2 && y < rows[k + 1][0]) k++;
        const [ya, xa, za] = rows[k], [yb, xb, zb] = rows[k + 1];
        const t = Math.min(1, Math.max(0, (ya - y) / (ya - yb)));
        const down = Math.min(1, Math.max(0, (top - y) / (top - bottom)));
        const fold = 1 + (Math.cos(angle * folds) * 0.7 + Math.cos(angle * folds * 0.5 + 1.3) * 0.5) * (deep / 0.3) * down;
        const rx = (xa + (xb - xa) * t) * fold, rz = (za + (zb - za) * t) * fold;
        const q = len(x / rx, z0 / rz) || 1e-6;
        let d = Math.abs((q - 1) * len(x, z0) / q) - thick;
        d = Math.max(d, y - top, bottom + hem(angle) - y);
        return open ? Math.max(d, open(angle, y, x, z0)) : d * 0.85;
      },
      bones,
      box: [[-wide, wide], [bottom, top], [z - wide, z + wide]],
    }, options);
  }

  /** The same shapes a little fatter: a garment that fits. Shapes can be left out by their number. */
  over(layer, by, skip = []) {
    layer.shapes.forEach((s, i) => {
      if (skip.includes(i) || s.cut) return;
      this.shapes.push({ ...s, far: (x, y, z) => s.far(x, y, z) - by, box: s.box.map(([a, b]) => [a - by, b + by]), limits: s.limits.map((v, k) => v + (k % 2 ? by : -by)), low: new THREE.Color(this.color), high: this.top ? new THREE.Color(this.top) : null });
    });
    return this;
  }

  /** Distance to the surface, below 0 inside. shapes: only these, when the others are known to be far away. */
  far(x, y, z, shapes = this.shapes) {
    let d = 9;
    for (const s of shapes) {
      // A shape further away than the blend cannot change the result.
      if (fromBox(s.limits, x, y, z) > (s.cut ? -d : d) + s.blend) continue;
      const e = s.far(x, y, z);
      d = s.cut ? -melt(-d, e, s.blend) : melt(d, e, s.blend);
    }
    return this.inside && d < 0.3 ? -melt(-d, -this.inside(x, y, z), this.edge) : d; // a worn edge, not a knife's
  }
}

const AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

export class Clay {
  layers = [];

  /**
   * bones: name -> { at: [x, y, z], parent }. Names that end in R get a twin that ends in L.
   * coarse: above 1 makes a simpler body with fewer triangles.
   */
  constructor(bones, cell = DETAILED ? 0.016 : 0.0185, coarse = 1) {
    this.bones = {};
    this.cell = cell * coarse;
    this.coarse = coarse;
    for (const [name, { at, parent }] of Object.entries(bones)) {
      this.bones[name] = { at, parent };
      if (name.endsWith('R')) this.bones[swapSide(name)] = { at: [-at[0], at[1], at[2]], parent: parent && swapSide(parent) };
    }
    this.names = Object.keys(this.bones);
  }

  /** color, grain, blend, inside(x, y, z): above 0 there is nothing. paint(p, n, color) changes the colour per point. */
  layer(options) {
    const layer = new Layer(this, options);
    this.layers.push(layer);
    return layer;
  }

  /** Where a line from a point in some direction meets a layer. For placing eyes, straps and buttons. */
  static onto(layer, [x, y, z], [dx, dy, dz], lift = 0) {
    const size = len(dx, dy, dz);
    let t = 0;
    for (let i = 0; i < 60; i++) {
      const d = layer.far(x + (dx / size) * t, y + (dy / size) * t, z + (dz / size) * t) - lift;
      if (d < 0.0008) break;
      t += d * 0.9;
      if (t > 3) return [x, y, z];
    }
    return [x + (dx / size) * t, y + (dy / size) * t, z + (dz / size) * t];
  }

  /** A layer in one grid, or with finer ones for its `fine` parts: [{ box: [x0, x1, y0, y1, z0, z1], cell }]. They meet where they overlap a little. */
  #surface(layer) {
    const within = (b, x, y, z) => Math.max(b[0] - x, x - b[1], b[2] - y, y - b[3], b[4] - z, z - b[5]), all = { points: [], index: [], cells: [] };
    const add = ({ points, index }, cell) => { const start = all.points.length / 3; for (const v of points) all.points.push(v); for (const i of index) all.index.push(i + start); for (let i = 0; i < points.length; i += 3) all.cells.push(cell); };
    const cell = layer.cell ?? this.cell;
    add(this.#grid(layer, cell, null, layer.fine.length ? (x, y, z) => { let d = -9; for (const f of layer.fine) d = Math.max(d, -within(f.box, x, y, z)); return d - 0.034; } : null), cell);
    for (const f of layer.fine) add(this.#grid(layer, f.cell, f.box, (x, y, z) => within(f.box, x, y, z) - 0.006), f.cell);
    return all;
  }

  #grid(layer, cell, box, clip) {
    const pad = cell * 2.5;
    const solid = layer.shapes.filter((s) => !s.cut), from = (i) => Math.min(...solid.map((s) => s.box[i][0])), till = (i) => Math.max(...solid.map((s) => s.box[i][1]));
    const low = [0, 1, 2].map((i) => (box ? Math.max(box[i * 2], from(i)) : from(i)) - pad);
    const size = [0, 1, 2].map((i) => Math.ceil(((box ? Math.min(box[i * 2 + 1], till(i)) : till(i)) + pad - low[i]) / cell) + 1);
    const [nx, ny, nz] = size;
    const values = new Float32Array(nx * ny * nz).fill(1);
    const B = 6; // whole blocks far from the surface are skipped
    const near = cell * B * 0.9 + 0.03;
    for (let bz = 0; bz < nz; bz += B) for (let by = 0; by < ny; by += B) for (let bx = 0; bx < nx; bx += B) {
      const mx = low[0] + (bx + B / 2) * cell, my = low[1] + (by + B / 2) * cell, mz = low[2] + (bz + B / 2) * cell;
      const around = layer.shapes.filter((s) => fromBox(s.limits, mx, my, mz) < near * 2 + s.blend);
      const middle = layer.far(mx, my, mz, around);
      const skip = Math.abs(middle) > near;
      for (let k = bz; k < Math.min(nz, bz + B); k++) for (let j = by; j < Math.min(ny, by + B); j++) for (let i = bx; i < Math.min(nx, bx + B); i++) {
        values[(k * ny + j) * nx + i] = skip ? middle : layer.far(low[0] + i * cell, low[1] + j * cell, low[2] + k * cell, around);
      }
    }
    if (clip) for (let k = 0, at = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, at++) values[at] = Math.max(values[at], clip(low[0] + i * cell, low[1] + j * cell, low[2] + k * cell));
    // Surface nets: one point in every cell that the surface passes through.
    const ids = new Int32Array(values.length).fill(-1);
    const points = [];
    const step = [1, nx, nx * ny];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const at = (k * ny + j) * nx + i;
      let count = 0, sx = 0, sy = 0, sz = 0;
      const corner = (n) => values[at + (n & 1) + (n & 2 ? nx : 0) + (n & 4 ? nx * ny : 0)];
      let below = 0;
      for (let n = 0; n < 8; n++) if (corner(n) < 0) below++;
      if (below === 0 || below === 8) continue;
      for (let n = 0; n < 8; n++) {
        for (const bit of [1, 2, 4]) {
          if (n & bit) continue;
          const a = corner(n), b = corner(n | bit);
          if ((a < 0) === (b < 0)) continue;
          const t = a / (a - b);
          sx += (n & 1) + (bit === 1 ? t : 0);
          sy += ((n >> 1) & 1) + (bit === 2 ? t : 0);
          sz += ((n >> 2) & 1) + (bit === 4 ? t : 0);
          count++;
        }
      }
      ids[at] = points.length / 3;
      points.push(low[0] + (i + sx / count) * cell, low[1] + (j + sy / count) * cell, low[2] + (k + sz / count) * cell);
    }
    const index = [];
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const at = (k * ny + j) * nx + i;
      for (let axis = 0; axis < 3; axis++) {
        const a = values[at], b = values[at + step[axis]];
        if ((a < 0) === (b < 0)) continue;
        const u = step[(axis + 1) % 3], v = step[(axis + 2) % 3];
        const p = ids[at], q = ids[at - u], r = ids[at - u - v], s = ids[at - v];
        if (p < 0 || q < 0 || r < 0 || s < 0) continue;
        if (a < 0) index.push(p, q, r, p, r, s);
        else index.push(p, r, q, p, s, r);
      }
    }
    if (!clip) return { points, index };
    // Where a part was only cut off, it stays open
    const cap = []; for (let i = 0; i < points.length; i += 3) cap.push(layer.far(points[i], points[i + 1], points[i + 2]) < -cell * 0.45);
    const kept = []; for (let i = 0; i < index.length; i += 3) if (!(cap[index[i]] || cap[index[i + 1]] || cap[index[i + 2]])) kept.push(index[i], index[i + 1], index[i + 2]);
    return { points, index: kept };
  }

  /** How much of the light is kept away from a point, by all layers up to `till`. */
  #shade(x, y, z, n, boxes, till = this.layers.length) {
    let dark = 0;
    for (const [d, w] of [[0.03, 0.34], [0.07, 0.36], [0.15, 0.4]]) {
      let open = Infinity;
      const px = x + n[0] * d, py = y + n[1] * d, pz = z + n[2] * d;
      for (let k = 0; k < till; k++) if (fromBox(boxes[k], px, py, pz) < Math.min(open, d)) open = Math.min(open, this.layers[k].far(px, py, pz));
      dark += Math.max(0, 1 - Math.max(0, open) / d) * w;
    }
    return dark;
  }
  #boxes() { return this.layers.map((l) => [0, 1, 2].map((i) => [Math.min(...l.shapes.map((s) => s.box[i][0])) - l.blend, Math.max(...l.shapes.map((s) => s.box[i][1])) + l.blend]).flat()); }

  /** What the layers from `first` on do to a skin made of those before: for each of its points how much light is left, from 1 to 255, or 0 where nobody can see it. */
  veil(g, first) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, out = new Uint8Array(P.length / 3), boxes = this.#boxes(), light = (dark) => 1 - Math.min(0.72, dark * 0.8);
    for (let i = 0, o = 0; i < out.length; i++, o += 3) {
      const x = P[o], y = P[o + 1], z = P[o + 2], n = [N[o], N[o + 1], N[o + 2]], dark = this.#shade(x, y, z, n, boxes);
      const hidden = dark > 0.3 && this.layers.some((l, k) => k >= first && fromBox(boxes[k], x, y, z) === 0 && l.far(x, y, z) < -0.012);
      out[i] = hidden ? 0 : Math.max(1, Math.min(255, Math.round((255 * light(dark)) / light(this.#shade(x, y, z, n, boxes, first)))));
    }
    return out;
  }

  /** The layers from `from` to `till` as one geometry for a SkinnedMesh: the skin, the clothes, or both. */
  build(from = 0, till = this.layers.length) {
    const out = { position: [], normal: [], color: [], grain: [], skinIndex: [], skinWeight: [], index: [] };
    const c = new THREE.Color(), one = new THREE.Color();
    const boxes = this.#boxes(), all = this.layers;
    for (const layer of all.slice(from, till)) {
      const covered = []; // points that no one can see, deep inside another layer
      const { points, index, cells } = this.#surface(layer);
      const start = out.position.length / 3;
      for (let i = 0; i < points.length; i += 3) {
        let [x, y, z] = [points[i], points[i + 1], points[i + 2]];
        let n = [0, 1, 0];
        const cell = cells[i / 3], e = cell * 0.4;
        // Pull the point onto the true surface, which also gives the direction it faces.
        for (let pass = 0; pass < 4; pass++) {
          n = AXES.map(([ax, ay, az]) => layer.far(x + ax * e, y + ay * e, z + az * e) - layer.far(x - ax * e, y - ay * e, z - az * e));
          const size = len(...n) || 1;
          n = n.map((v) => v / size);
          if (pass === 3) break;
          const d = Math.max(-cell, Math.min(cell, layer.far(x, y, z))) * (pass ? 0.7 : 1);
          x -= n[0] * d; y -= n[1] * d; z -= n[2] * d;
        }
        // Colour and bones come from the shapes close by.
        const solid = layer.shapes.filter((s) => !s.cut && fromBox(s.limits, x, y, z) < 0.16);
        const far = solid.map((s) => s.far(x, y, z));
        const least = Math.min(...far);
        const pull = new Map();
        let sum = 0;
        c.setRGB(0, 0, 0);
        solid.forEach((s, k) => {
          const w = Math.exp((least - far[k]) * 70);
          if (w > 0.01) {
            one.copy(s.low);
            if (s.high) one.lerp(s.high, smooth(s.box[1][0], s.box[1][1], y));
            c.r += one.r * w; c.g += one.g * w; c.b += one.b * w;
            sum += w;
          }
          const b = Math.exp((least - far[k]) * 28);
          if (b > 0.02) for (const [bone, share] of s.bones(x, y, z)) pull.set(bone, (pull.get(bone) ?? 0) + b * share);
        });
        c.multiplyScalar(1 / sum);
        layer.paint?.({ x, y, z }, { x: n[0], y: n[1], z: n[2] }, c);
        // Creases and places under clothes get less light.
        const dark = this.#shade(x, y, z, n, boxes, from ? undefined : till);
        c.multiplyScalar(1 - Math.min(0.72, dark * 0.8));
        covered.push(dark > 0.3 && all.some((other, k) => other !== layer && (from > 0 || k < till) && fromBox(boxes[k], x, y, z) === 0 && other.far(x, y, z) < -0.012));

        const four = [...pull].sort((a, b) => b[1] - a[1]).slice(0, 4);
        const total = four.reduce((a, b) => a + b[1], 0);
        out.position.push(x, y, z);
        out.normal.push(...n);
        out.color.push(c.r, c.g, c.b);
        out.grain.push(GRAIN[layer.grain]);
        for (let k = 0; k < 4; k++) {
          out.skinIndex.push(four[k] ? this.names.indexOf(four[k][0]) : 0);
          out.skinWeight.push(four[k] ? four[k][1] / total : 0);
        }
      }
      for (let i = 0; i < index.length; i += 3) {
        const [a, b, d] = [index[i], index[i + 1], index[i + 2]];
        if (!(covered[a] && covered[b] && covered[d])) out.index.push(start + a, start + b, start + d);
      }
    }
    // Points that nothing uses any more are left out
    const count = out.grain.length, to = new Int32Array(count).fill(-1), used = []; for (const i of out.index) if (to[i] < 0) { to[i] = used.length; used.push(i); }
    for (const [name, wide] of [['position', 3], ['normal', 3], ['color', 3], ['grain', 1], ['skinIndex', 4], ['skinWeight', 4]]) { const from = out[name], list = new Array(used.length * wide); used.forEach((i, k) => { for (let q = 0; q < wide; q++) list[k * wide + q] = from[i * wide + q]; }); out[name] = list; }
    out.index = out.index.map((i) => to[i]);
    const g = new THREE.BufferGeometry();
    for (const [name, wide] of [['position', 3], ['normal', 3], ['color', 3], ['grain', 1], ['skinWeight', 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(out[name], wide));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(out.skinIndex, 4));
    g.setIndex(out.index);
    return g;
  }
}

// Shared by everything a hero is made of: a fine surface pattern, and light that catches the edges.
const PATTERN = `
  float hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float soft(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  // Rounded cells, for scales and leather: high in the middle, low at the edges.
  float cells(vec3 p) {
    vec3 i = floor(p), f = fract(p); float a = 9.0, b = 9.0;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
      vec3 g = vec3(x, y, z); vec3 o = vec3(hash3(i + g), hash3(i + g + 17.0), hash3(i + g + 41.0)) * 0.7 + 0.15;
      float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return smoothstep(0.0, 0.5, b - a);
  }`;

/** Gives a standard material the pattern. grain: a number from GRAIN for the whole material, or null to read it per point. */
function patterned(material, grain = null) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vRest; varying float vGrain;\n${grain === null ? 'attribute float grain;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest = position; vGrain = ${grain === null ? 'grain' : grain.toFixed(1)};`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vRest; varying float vGrain;\n${PATTERN}\nfloat relief = 0.0;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float close = length(fwidth(vRest)); // size of a pixel on the surface
        float blotch = soft(vRest * 9.0) * 0.6 + soft(vRest * 23.0) * 0.4;
        diffuseColor.rgb *= 0.92 + blotch * 0.16;
        if (vGrain > 0.5 && vGrain < 1.5) {
          float s = cells(vRest * vec3(36.0, 42.0, 36.0));
          float fine = smoothstep(0.012, 0.003, close);
          relief = s * 0.0028 * fine; diffuseColor.rgb *= mix(1.0, 0.8 + 0.24 * s, fine);
        } else if (vGrain > 1.5 && vGrain < 2.5) {
          float fine = smoothstep(0.004, 0.001, close);
          vec3 w = vRest * 520.0; float weave = sin(w.x + w.z) * sin(w.y + w.x * 0.3);
          relief = weave * 0.0009 * fine + soft(vRest * vec3(16.0, 7.0, 16.0)) * 0.018; diffuseColor.rgb *= 1.0 + weave * 0.06 * fine;
        } else if (vGrain > 2.5 && vGrain < 3.5) {
          float fine = smoothstep(0.012, 0.003, close);
          float s = cells(vRest * 62.0); float worn = soft(vRest * 12.0 + 7.0);
          relief = s * 0.0016 * fine + worn * 0.012; diffuseColor.rgb *= mix(1.0, 0.84 + 0.18 * s, fine) * (0.82 + 0.4 * worn * worn);
        } else if (vGrain > 3.5) {
          float fine = smoothstep(0.016, 0.004, close);
          float s = soft(vec3(vRest.x * 62.0 + sin(vRest.y * 14.0) * 1.6, vRest.y * 7.0, vRest.z * 62.0));
          relief = s * 0.011 * fine; diffuseColor.rgb *= mix(1.0, 0.62 + 0.66 * s, fine);
        } else {
          relief = soft(vRest * 38.0) * 0.0022 * smoothstep(0.02, 0.005, close);
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
          vec3 r1 = cross(py, normal), r2 = cross(normal, px);
          float det = dot(px, r1) * faceDirection;
          vec3 g = sign(det) * (dFdx(relief) * r1 + dFdy(relief) * r2);
          normal = normalize(abs(det) * normal - g);
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float edge = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0);
        totalEmissiveRadiance += (diffuseColor.rgb * 0.5 + vec3(0.05, 0.06, 0.08)) * edge * (0.35 + 0.65 * max(0.0, normal.y));`);
  };
  material.customProgramCacheKey = () => `dress ${grain}`;
  return material;
}

const std = (options) => new THREE.MeshStandardMaterial({ vertexColors: true, ...options });
/** Characters are small, so the pattern on them is finer than on houses. The light catches their edges. */
const dress = (material, grain) => (DETAILED ? surfaced(material, { fine: 2.6, rim: true }) : patterned(material, grain));
export const SKIN = dress(std({ roughness: 0.72 }));
/** Replaces the plain finishes of a Kit for things that heroes wear and carry. */
export const DRESSED = {
  matte: dress(std({ roughness: DETAILED ? 0.74 : 0.78 }), GRAIN.skin),
  cloth: dress(std({ roughness: DETAILED ? 0.9 : 0.92, side: THREE.DoubleSide }), GRAIN.skin),
  leather: dress(std({ roughness: 0.66 }), GRAIN.leather),
  hair: dress(std({ roughness: 0.7 }), GRAIN.hair),
  metal: dress(std({ roughness: 0.3, metalness: 0.85 }), GRAIN.skin),
};

/** The surface that belongs to each kind of grain. An owl has feathers for hair. */
const MADE_OF = { skin: 'skin', scales: 'scales', cloth: 'cloth', leather: 'leather', hair: 'fur', linen: 'cloth', gold: 'engraved', steel: 'steel', bark: 'bark', bone: 'bone', stone: 'rock', wrap: 'cloth', jelly: 'jelly', straw: 'thatch' };
/** Adds to a sculpted body what surface.js needs. It lies on the body as it stands at rest, and moves with it. */
export function clad(geometry, { hair = 'fur' } = {}) {
  if (!DETAILED) return geometry;
  const kinds = Object.keys(GRAIN).map((name) => surfaceOf(name === 'hair' ? hair : MADE_OF[name]));
  geometry.setAttribute('lay', geometry.attributes.position);
  geometry.setAttribute('layN', geometry.attributes.normal);
  geometry.setAttribute('surf', new THREE.BufferAttribute(Uint8Array.from(geometry.attributes.grain.array, (g) => kinds[g]), 1));
  geometry.setAttribute('wear', new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count), 1)); // worked into the colours already
  return geometry;
}
