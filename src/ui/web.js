// The whole tree of abilities on one big map: move over it, zoom in and out, and look at anything.
import { MOVES } from '../rules/moves.js';
import { ROOT } from '../rules/tree.js';
import { canLearn } from '../rules/hero.js';
import { stick } from '../play/input.js';
import { iconPath, moveLines } from './icons.js';

export const CLOSE = { root: 0.1, body: 0.12, disc: 0.16, group: 0.3, path: 0.55, ability: 0.95 };
const TAU = Math.PI * 2, RING = [0, 1250, 2550, 4000, 5560], FAR = 6500, WIDE = 600, THIN = 0.3;
const SIZE = { root: 380, body: 310, disc: 220, group: 155, path: 100, ability: 31 };

/** Where everything stands: the paths share the circle evenly, and what leads to them is in the middle of what it opens. */
export function layout() {
  const all = [], paths = []; let turn = 0;
  const opens = (n) => MOVES.has(n.path.abilities[0].id), count = (n) => (n.path ? (opens(n) ? 1 : THIN) : n.children.reduce((s, c) => s + count(c), 0)), step = TAU / count(ROOT), full = (RING[4] + 380) * step / WIDE;
  const add = (n) => { all.push(n); return n; }, at = (a, r) => ({ x: Math.cos(a) * r, y: Math.sin(a) * r, a });
  // Some groups hold groups of their own, which stand between them and their paths
  const mix4 = (depth) => RING[3] + (RING[4] - RING[3]) * (1 - 0.5 ** (depth - 3));
  function place(n, depth, up, hue) {
    const from = turn, own = add({ id: n.id, ref: n, kind: n.path ? 'path' : ['root', 'body', 'disc', 'group'][Math.min(3, depth)], name: n.name, hue: n.hue ?? hue, up }); own.r = SIZE[own.kind] * (depth > 3 && !n.path ? 0.75 : 1);
    if (n.path) { own.open = opens(n); const wide = own.open ? 1 : THIN; turn += wide; Object.assign(own, at((from + wide / 2) * step - Math.PI / 2, RING[4])); own.small = own.open ? 1 : 0.45; own.r *= own.small; paths.push(own); grow(own, n.path); } else {
      const kids = n.children.map((c) => place(c, depth + 1, own, n.hue ?? hue)); Object.assign(own, at(((from + turn) / 2) * step - Math.PI / 2, depth > 3 ? mix4(depth) : RING[depth])); own.open = kids.some((k) => k.open);
    }
    return own;
  }
  /** One path: its first ability, the three that it opens, and a small fan of three after each. No line crosses another. */
  function grow(own, p) {
    const A = p.spots, a = own.a, k = own.small, side = (r, off) => { const c = Math.cos(a), s = Math.sin(a); r = RING[4] + r * (k < 1 ? 0.62 : 1); off *= (k < 1 ? THIN : 1) * Math.min(1.15, full); return { x: c * r - s * off, y: s * r + c * off, a }; };
    const put = (n, r, off, up) => add({ id: A[n].id, ref: A[n], kind: 'ability', name: A[n].name, hue: p.hue, up, r: SIZE.ability * k * (A[n].mastery ? 1.5 : n ? 1 : 1.25), open: MOVES.has(A[n].id), in: own, ...side(r, off) });
    const root = put(0, 200, 0, own); p.branches.forEach((b, i) => { const off = (i - 1) * 200, first = put(b.first, 350, off, root); const fan = [[], [[510, 0]], [[500, -46], [500, 46]], [[500, -52], [620, 0], [500, 52]]][b.rest.length]; b.rest.forEach((n, j) => put(n, fan[j][0], off + fan[j][1], first)); });
    put(A.length - 1, 780, 0, root).far = true;
  }
  place(ROOT, 0, null, 85); for (const n of all) { n.path2d = null; } return all;
}
const wrap = (text) => { const w = text.split(' '); if (w.length < 2 || text.length < 12) return [text]; let best = [text], much = 99; for (let i = 1; i < w.length; i++) { const l = [w.slice(0, i).join(' '), w.slice(i).join(' ')], m = Math.max(l[0].length, l[1].length); if (m < much) { much = m; best = l; } } return best; };

/** onPick(node): what is looked at has changed. onUse(node): it was pressed again. */
export function createWeb({ input, onPick, onUse }) {
  const el = document.createElement('canvas'); el.className = 'web'; el.tabIndex = 0; el.dataset.focus = el.dataset.own = el.dataset.first = ''; el.setAttribute('aria-label', 'The whole skill tree. Arrow keys move between abilities.');
  let nodes = null, byId = null, hero = null, pick = null, over = null, found = null, dirty = true, w = 0, h = 0, dpr = 1, time = 0; const cam = { x: 0, y: 0, z: 0.13 }, to = { x: 0, y: 0, z: 0.13 }, shown = new Map(), flash = new Map(), colors = new Map(), fingers = new Map(); let pinch = 0, moved = 0, steered = false;
  // willReadFrequently keeps the picture in the computer's own memory. On the graphics card it can be thrown out to make room for the world behind it, and then every ability is gone at once
  const g = el.getContext('2d', { willReadFrequently: true }), ready = () => { if (!nodes) { nodes = layout(); byId = new Map(nodes.map((n) => [n.id, n])); for (const n of nodes) n.lines = wrap(n.name); } };
  const tint = (hue) => { let c = colors.get(hue); if (!c) colors.set(hue, (c = { fill: `oklch(0.76 0.15 ${hue})`, ink: `oklch(0.88 0.09 ${hue})`, soft: `oklch(0.42 0.07 ${hue})`, dark: `oklch(0.29 0.035 ${hue})`, line: `oklch(0.52 0.08 ${hue})` })); return c; };
  const state = (n) => (hero.owned.includes(n.id) ? 3 : n.open && canLearn(hero, n.ref) ? 2 : n.open ? 1 : 0), most = (x, y) => { const d = Math.hypot(x, y), at = [[0, 0.17], [1250, 0.2], [2550, 0.28], [4000, 0.5], [5200, 1.1], [5600, 1.6]]; for (let i = 1; i < at.length; i++) if (d < at[i][0]) { const k = (d - at[i - 1][0]) / (at[i][0] - at[i - 1][0]); return at[i - 1][1] + (at[i][1] - at[i - 1][1]) * k; } return 1.6; };
  /** Never so close, or so far out, that there is nothing to see. */
  const keep = () => { const l = Math.hypot(to.x, to.y); if (l > FAR) { to.x *= FAR / l; to.y *= FAR / l; } to.z = Math.max(fit(), Math.min(most(to.x, to.y), to.z)); dirty = true; };
  const lit = (n) => (n.kind === 'ability' ? shown.get(n.id) === 3 : n.lit);
  const web = {
    el, get pick() { return pick; },
    /** The hero whose tree it is. */
    of(who) { ready(); hero = who; for (const n of nodes) if (n.kind === 'ability') { const s = state(n), was = shown.get(n.id); if (was !== undefined && was < 3 && s === 3) flash.set(n, 1); shown.set(n.id, s); }
      if (hero.nodes) { for (const n of nodes) if (n.kind !== 'ability') { const s = n.kind === 'root' || hero.nodes.includes(n.id) ? 3 : canLearn(hero, n.ref) ? 2 : n.open ? 1 : 0, was = shown.get(n.id); if (was !== undefined && was < 3 && s === 3) flash.set(n, 1); shown.set(n.id, s); n.lit = s === 3; } dirty = true; return; }
      for (const n of nodes) n.lit = false; for (const n of nodes) if (n.kind === 'ability' && shown.get(n.id) === 3) for (let u = n.up; u; u = u.up) u.lit = true; dirty = true; },
    look(id, fly = true, quiet = false) { ready(); const n = byId.get(id); if (!n) return; pick = n; dirty = true; if (fly) { Object.assign(to, { x: n.x, y: n.y, z: Math.max(CLOSE[n.kind] * scale(), n.kind === 'ability' ? Math.min(to.z, 1.3) : 0) * (n.kind === 'ability' && n.in.small < 1 ? 1.35 : 1) }); if (n.kind !== 'ability' && n.kind !== 'root') Object.assign(to, around(n)); keep(); } if (!quiet) onPick(n); },
    /** Everything at once, or back to it. */
    whole() { Object.assign(to, { x: 0, y: 0, z: fit() }); dirty = true; }, get far() { return to.z > fit() * 1.25; },
    zoom(by) { to.z *= by; keep(); }, snap() { Object.assign(cam, to); },
    /** Marks everything whose name or words hold the text. Gives how many there are. */
    find(text) { ready(); const q = text.trim().toLowerCase(); found = q.length < 2 ? null : nodes.filter((n) => n.name.toLowerCase().includes(q) || (n.kind === 'ability' && n.open && n.ref.text.toLowerCase().includes(q))); if (found) { const rank = (n) => (n.name.toLowerCase().startsWith(q) ? 0 : n.name.toLowerCase().includes(q) ? 1 : 2) + (n.open ? 0 : 3); found.sort((a, b) => rank(a) - rank(b)); found.n = -1; found.all = new Set(found); } dirty = true; return found?.length ?? null; },
    next() { if (!found?.length) return; found.n = (found.n + 1) % found.length; web.look(found[found.n].id); },
    hop(x, y) { if (!pick) return web.look('start'); let best = null, much = 1e9; for (const n of nodes) { if (n === pick) continue; const dx = n.x - pick.x, dy = n.y - pick.y, d = Math.hypot(dx, dy), along = (dx * x + dy * y) / d; if (along < 0.5) continue; const kin = n.up === pick || pick.up === n ? 0.6 : 1, s = d * (1 + 2.2 * (1 - along)) * kin; if (s < much) { much = s; best = n; } } if (best) web.look(best.id); },
    /** Each frame that it can be seen. */
    update(dt, focused) {
      if (!el.isConnected) return; const r = el.getBoundingClientRect(), d = Math.min(2, devicePixelRatio); if (r.width !== w || r.height !== h || d !== dpr) { const first = !w; w = r.width; h = r.height; dpr = d; el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); dirty = true; if (first) web.snap(); } if (!w) return;
      const p = focused && input.device === 'gamepad' ? input.pad() : null; if (p) {
        const [lx, ly] = stick(p.axes[0], p.axes[1]), [rx, ry] = stick(p.axes[2], p.axes[3]), x = lx + rx, y = ly + ry, zoom = (p.buttons[7]?.value ?? 0) - (p.buttons[6]?.value ?? 0); if (zoom) web.zoom(Math.exp(zoom * dt * 1.9));
        if (x || y) { to.x += (x * dt * 880) / cam.z; to.y += (y * dt * 880) / cam.z; keep(); steered = true; const n = nearest(cam.x, cam.y, 150); if (n && n !== pick) { pick = n; onPick(n); } }
        for (const [k, dx, dy] of [['LEFT', -1, 0], ['RIGHT', 1, 0], ['UP', 0, -1], ['DOWN', 0, 1]]) if (input.pads.has(k)) { steered = false; web.hop(dx, dy); }
      } else steered = false;
      if (![to.x, to.y, to.z, cam.x, cam.y, cam.z].every(Number.isFinite) || cam.z <= 0) { Object.assign(to, { x: 0, y: 0, z: fit() }); Object.assign(cam, to); dirty = true; }
      const k = 1 - Math.exp(-9 * dt); for (const q of ['x', 'y']) cam[q] += (to[q] - cam[q]) * k; cam.z *= (to.z / cam.z) ** k; if (Math.abs(to.x - cam.x) * cam.z > 0.15 || Math.abs(to.y - cam.y) * cam.z > 0.15 || Math.abs(to.z / cam.z - 1) > 0.001) dirty = true;
      time += dt; for (const [n, t] of flash) { dirty = true; if (t - dt * 1.2 <= 0) flash.delete(n); else flash.set(n, t - dt * 1.2); } if (dirty && !g.isContextLost?.()) { dirty = false; draw(); }
    },
  };
  /** Where to look from to see everything that something opens, down to the last ability: pressing on a choice never leaves one with an empty picture. */
  function around(n) {
    const box = [n.x - n.r, n.y - n.r, n.x + n.r, n.y + n.r]; for (const q of nodes) { let u = q; while (u && u !== n) u = u.up; if (u && q.open) { box[0] = Math.min(box[0], q.x - q.r); box[1] = Math.min(box[1], q.y - q.r); box[2] = Math.max(box[2], q.x + q.r); box[3] = Math.max(box[3], q.y + q.r); } }
    return { x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2, z: Math.min(1.2, (w || 700) * 0.9 / (box[2] - box[0]), ((h || 500) - 50) / (box[3] - box[1])) };
  }
  const fit = () => Math.min(w || 700, h || 500) / 13000, scale = () => Math.max(0.55, Math.min(1.1, Math.min(w || 700, h || 500) / 560));
  function nearest(x, y, reach) { let best = null, much = reach / cam.z; for (const n of nodes) { const d = Math.hypot(n.x - x, n.y - y) - n.r; if (d < much) { much = d; best = n; } } return best; }
  const world = (e) => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left - w / 2) / cam.z + cam.x, (e.clientY - r.top - h / 2) / cam.z + cam.y]; };
  const taken = [], LOOK = { root: 0, body: 0, disc: 0, group: 0.058, path: 0.095, ability: 0.5 };
  function draw() {
    const z = cam.z, X = w / 2 - cam.x * z, Y = h / 2 - cam.y * z, inside = (n, more = 60) => { const x = n.x * z + X, y = n.y * z + Y, r = n.r * z + more; return x > -r && y > -r && x < w + r && y < h + r; }; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = 'round';
    const pale = (n) => found && !found.all.has(n);
    // what leads where
    for (const pass of [0, 1]) for (const n of nodes) {
      if (!n.up || +!!(lit(n) && (n.up.kind !== 'ability' || lit(n.up))) !== pass || (!inside(n, 400) && !inside(n.up, 400))) continue; const u = n.up, c = tint(n.hue), x0 = u.x * z + X, y0 = u.y * z + Y, x1 = n.x * z + X, y1 = n.y * z + Y; g.beginPath(); g.moveTo(x0, y0);
      if (n.far) continue; if (n.kind === 'ability') g.lineTo(x1, y1); else { const m = (Math.hypot(u.x, u.y) + Math.hypot(n.x, n.y)) / 2, a = u.kind === 'root' ? n.a : u.a; g.bezierCurveTo(Math.cos(a) * m * z + X, Math.sin(a) * m * z + Y, Math.cos(n.a) * m * z + X, Math.sin(n.a) * m * z + Y, x1, y1); }
      g.strokeStyle = pass ? c.fill : n.open ? c.line : '#2f3d36'; g.globalAlpha = found ? 0.25 : 1; g.lineWidth = Math.max(pass ? 1.6 : 0.7, Math.min(7, { body: 40, disc: 28, group: 20, path: 12, ability: 5 }[n.kind] * z * (pass ? 1.5 : 1))); g.stroke();
    }
    for (const n of nodes) if (n.far && inside(n)) { const u = n.up, k = lit(n); g.beginPath(); g.setLineDash([3, 7]); g.moveTo(u.x * z + X, u.y * z + Y); g.globalAlpha = found ? 0.15 : 0.45; g.strokeStyle = k ? tint(n.hue).fill : '#3c4d44'; g.lineWidth = 1.5; if (z > 0.4) { const a0 = n.a, b = n.in.small < 1 ? 0.3 : 1, q = [RING[4] + 660 * (b < 1 ? 0.62 : 1), RING[4] + 780 * (b < 1 ? 0.62 : 1)]; g.beginPath(); g.moveTo(Math.cos(a0) * q[0] * z + X, Math.sin(a0) * q[0] * z + Y); g.lineTo(n.x * z + X, n.y * z + Y); g.stroke(); } g.setLineDash([]); g.globalAlpha = 1; }
    for (const n of nodes) if (inside(n)) { try { dot(n, n.x * z + X, n.y * z + Y, z, pale(n)); } catch (e) { if (!n.bad) console.error(n.id, e); n.bad = true; g.restore(); } } g.globalAlpha = 1; // one that fails does not take the others with it
    // names, the big ones last
    taken.length = 0; g.textAlign = 'center'; g.lineJoin = 'round'; const order = []; for (let i = nodes.length - 1; i >= 0; i--) { const n = nodes[i]; if (z < LOOK[n.kind] && n !== pick && n !== over && !(found?.all.has(n) && z > 0.25)) continue; if (n.kind !== 'ability' && !n.open && z < 0.2 && n !== pick && n !== over) continue; if (n.kind === 'ability' && n.in.small < 1 && z < 1.15 && n !== pick && n !== over) continue; if (inside(n)) order.push(n); }
    const first = (n) => (n === pick ? 0 : n === over ? 1 : found?.all.has(n) ? 2 : { root: 3, body: 4, disc: 5, group: 6, path: 7, ability: 8 }[n.kind]); order.sort((a, b) => first(a) - first(b)); for (const n of order) name(n, n.x * z + X, n.y * z + Y, z, pale(n) && n !== pick && n !== over);
    if (steered) { g.beginPath(); g.arc(w / 2, h / 2, 5, 0, TAU); g.fillStyle = '#ffffffb0'; g.fill(); }
  }
  function dot(n, x, y, z, pale) {
    const c = tint(n.hue), s = n.kind === 'ability' || hero.nodes ? shown.get(n.id) : n.open ? (n.lit ? 3 : 2) : 0, small = n.kind === 'ability', r = Math.max(small ? 1.6 : 4, n.r * z), f = flash.get(n); g.globalAlpha = pale ? 0.22 : 1;
    if (s === 3 && small) { g.beginPath(); g.arc(x, y, r * 1.6 + 1, 0, TAU); g.fillStyle = c.fill; g.globalAlpha *= 0.22; g.fill(); g.globalAlpha = pale ? 0.22 : 1; }
    g.beginPath(); if (n.ref.mastery) for (let i = 0; i < 6; i++) g.lineTo(x + Math.cos((i / 6) * TAU + n.a) * r * 1.1, y + Math.sin((i / 6) * TAU + n.a) * r * 1.1); else g.arc(x, y, r, 0, TAU); g.closePath();
    g.fillStyle = small ? [r < 5 ? '#55685d' : '#18221d', r < 5 ? c.line : c.dark, r < 5 ? c.fill : c.soft, c.fill][s] : n.id === 'start' ? '#ffc233' : s ? (n.lit ? c.fill : s === 2 ? c.soft : c.dark) : '#1c2722'; g.fill();
    if (r > 4) { g.lineWidth = Math.max(1, Math.min(4, r * 0.09)); g.strokeStyle = small ? ['#3c4d44', c.line, c.fill, c.ink][s] : s > 1 ? c.fill : s ? c.line : '#3c4d44'; if (small && !s) g.setLineDash([r * 0.25, r * 0.22]); g.stroke(); g.setLineDash([]); }
    if (r > 9) { n.path2d ??= new Path2D(iconPath(small ? (n.ref.mastery ? 'k.mastery' : MOVES.has(n.id) ? (MOVES.get(n.id).do ? n.in.id : 'k.always') : 'k.lock') : n.id)); const q = (r * (small ? 1.15 : 1.2)) / 512; g.save(); g.translate(x - 256 * q, y - 256 * q); g.scale(q, q); g.fillStyle = s === 3 || n.id === 'start' ? '#10201a' : s ? c.ink : '#5d7267'; const l = small && !n.ref.mastery && moveLines(MOVES.get(n.id)); if (l) { n.how ??= new Path2D(l[3]); g.lineWidth = 30; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle; g.stroke(n.how); const marks = MOVES.get(n.id).do === 'wall' ? [[-20, 170], [148, 110], [316, 170]] : [[l[1], l[2]]]; for (const [a, b] of marks) { g.save(); g.translate(a, b); g.scale(l[0], l[0]); g.fill(n.path2d); g.restore(); } } else g.fill(n.path2d); g.restore(); }
    if (n === pick || n === over) { g.globalAlpha = 1; g.beginPath(); g.arc(x, y, r + 5, 0, TAU); g.lineWidth = n === pick ? 3 : 1.6; g.strokeStyle = n === pick ? '#fff' : '#ffffffa0'; g.stroke(); }
    if (f) { g.globalAlpha = f; g.beginPath(); g.arc(x, y, r + (1 - f) * 90, 0, TAU); g.lineWidth = 6 * f; g.strokeStyle = c.ink; g.stroke(); }
  }
  function name(n, x, y, z, pale) {
    const big = n.kind !== 'ability', size = big ? Math.max({ root: 17, body: 20, disc: 16, group: 13, path: 13.5 }[n.kind], Math.min(30, n.r * z * 0.34)) : 13.5, r = Math.max(big ? 4 : 1.6, n.r * z), s = big ? 0 : shown.get(n.id), lines = big ? [n.id === 'start' ? 'Start' : n.name] : n.lines; g.globalAlpha = pale ? 0.2 : 1; g.font = big ? `600 ${size}px "Grenze Gotisch", "Alegreya Sans", serif` : `700 ${size}px "Alegreya Sans", sans-serif`; g.lineWidth = 4; g.strokeStyle = '#131b17'; g.fillStyle = big ? (n.open ? '#f1f4ec' : '#7d9186') : ['#7d9186', '#c4d0c6', '#f1f4ec', tint(n.hue).ink][s];
    const half = Math.max(...lines.map((l) => g.measureText(l).width)) / 2 + 2, box = [x - half, y + r, x + half, y + r + 4 + lines.length * size]; if (n !== pick && taken.some((q) => q[0] < box[2] && q[2] > box[0] && q[1] < box[3] && q[3] > box[1])) return; taken.push(box);
    lines.forEach((l, i) => { const b = y + r + size * 0.95 + 3 + i * size * 0.98; g.strokeText(l, x, b); g.fillText(l, x, b); });
  }
  // ---- Mouse and fingers
  el.addEventListener('wheel', (e) => {
    e.preventDefault(); const r = el.getBoundingClientRect(), sx = e.clientX - r.left - w / 2, sy = e.clientY - r.top - h / 2, d = e.deltaY * [1, 36, 400][e.deltaMode], x = to.x + sx / to.z, y = to.y + sy / to.z; // what is under the mouse stays under it
    to.z *= Math.exp(-Math.max(-140, Math.min(140, d)) * 0.0022); keep(); to.x = x - sx / to.z; to.y = y - sy / to.z; keep();
  }, { passive: false });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => { if (e.button) return; el.setPointerCapture(e.pointerId); if (e.isPrimary) fingers.clear(); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) moved = 0; pinch = 0; });
  el.addEventListener('lostpointercapture', (e) => { fingers.delete(e.pointerId); pinch = 0; });
  el.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId); if (!f) { if (e.pointerType === 'mouse') { const n = nearest(...world(e), 8); if (n !== over) { over = n; el.style.cursor = n ? 'pointer' : ''; dirty = true; } } return; } const dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 5) { if (fingers.size === 1 && e.pointerType === 'mouse' && !e.buttons) { fingers.clear(); return; } const k = 1 / fingers.size / cam.z; to.x -= dx * k; to.y -= dy * k; cam.x -= dx * k; cam.y -= dy * k; keep(); } if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { to.z = (to.z * d) / pinch; keep(); cam.z = to.z; } pinch = d; }
  });
  const up = (e) => { if (!fingers.delete(e.pointerId) || fingers.size || moved > 5 || e.type === 'pointercancel') return; const n = nearest(...world(e), e.pointerType === 'mouse' ? 8 : 22); if (!n) return; const again = n === pick; web.look(n.id, !again || n.kind !== 'ability'); if (again) onUse(n, 'click'); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', () => { if (over) { over = null; dirty = true; } });
  el.addEventListener('focus', () => { dirty = true; });
  el.addEventListener('contextrestored', () => { dirty = true; }); // the graphics card took the picture away and gave it back
  el.addEventListener('keydown', (e) => { const way = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code]; if (way) { e.preventDefault(); web.hop(...way); } else if (e.code === 'Enter') { e.preventDefault(); if (pick) onUse(pick, 'key'); } else if (e.key === '+' || e.key === '=') web.zoom(1.3); else if (e.key === '-') web.zoom(1 / 1.3); });
  document.fonts?.ready.then(() => { dirty = true; });
  return web;
}
