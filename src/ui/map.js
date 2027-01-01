// The map of a place, drawn from the same numbers as the place itself.
import { KINDS } from '../world/biomes.js';

const drawn = new WeakMap();
function paint(zone) {
  if (drawn.has(zone)) return drawn.get(zone); const c = document.createElement('canvas'), g = c.getContext('2d'); let size, reach;
  if (zone.kind === 'land') {
    size = 560; reach = zone.radius + 12; c.width = c.height = size; const image = g.createImageData(size, size), step = (reach * 2) / size, line = []; 
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const x = (i + 0.5) * step - reach, z = (j + 0.5) * step - reach, far = Math.hypot(x, z), o = (j * size + i) * 4; if (far > zone.radius + 8) continue; const b = zone.lands(x, z), h = zone.height(x, z), slope = (h - (line[i] ?? h)) * 0.05; line[i] = h; let r = 0, gg = 0, bb = 0; for (const [k, s] of Object.entries(b)) { const q = KINDS[k]?.map; if (!q) continue; r += q[0] * s; gg += q[1] * s; bb += q[2] * s; }
      let k = 0.86 + Math.max(-0.28, Math.min(0.28, slope * 2)); const t = zone.trodden?.(x, z) ?? 0; if (t < 2.6 && Math.hypot(x, z) > 36) { r = r * 0.35 + 226 * 0.65; gg = gg * 0.35 + 200 * 0.65; bb = bb * 0.35 + 150 * 0.65; } if (zone.wet(x, h - 0.1, z) > 0.12) { r = 74; gg = 134; bb = 168; k = 1; } if (zone.burns(x, h, z)) { r = 255; gg = 120; bb = 40; k = 1; }
      image.data[o] = r * k; image.data[o + 1] = gg * k; image.data[o + 2] = bb * k; image.data[o + 3] = 255 * Math.min(1, (zone.radius + 8 - far) / 6);
    }
    g.putImageData(image, 0, 0); g.fillStyle = '#4a4038'; for (const q of zone.colliders) if (((q.r ?? 0) > 1.6 || (q.w ?? 0) > 2.5) && !((q.bottom ?? 0) > 20 + zone.height(q.x, q.z)) && q.top > zone.height(q.x, q.z) + 1.4 && (q.bottom ?? -99) < zone.height(q.x, q.z) + 2) { const px = (q.x + reach) / step, pz = (q.z + reach) / step; g.save(); g.translate(px, pz); if (q.r) { g.beginPath(); g.arc(0, 0, q.r / step, 0, 7); g.fill(); } else { g.rotate(-(q.yaw ?? 0)); g.fillRect(-q.w / 2 / step, -q.d / 2 / step, q.w / step, q.d / step); } g.restore(); }
    const out = { c, reach, mid: [0, 0] }; drawn.set(zone, out); return out;
  }
  const all = [...zone.rooms.map((r) => [r.x, r.z, r.r]), ...zone.tunnels.flatMap((t) => t.points.map((p) => [p.x, p.z, t.r]))], xs = all.flatMap(([x, , r]) => [x - r, x + r]), zs = all.flatMap(([, z, r]) => [z - r, z + r]), mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2]; reach = Math.max(Math.max(...xs) - mid[0], Math.max(...zs) - mid[1]) + 6; size = 420; c.width = c.height = size; const k = size / (reach * 2), P = (x, z) => [(x - mid[0] + reach) * k, (z - mid[1] + reach) * k];
  for (const [color, more] of [['#cdb98a', 2.4], ['#564b3e', 0]]) { g.fillStyle = g.strokeStyle = color; g.lineCap = g.lineJoin = 'round'; for (const t of zone.tunnels) { g.lineWidth = (t.r * 2 + more) * k; g.beginPath(); t.points.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(p.x, p.z))); g.stroke(); } for (const r of zone.rooms) { g.beginPath(); g.arc(...P(r.x, r.z), (r.r + more / 2) * k, 0, 7); g.fill(); } }
  const out = { c, reach, mid }; drawn.set(zone, out); return out;
}
/** Draws a place with everyone in it. wide: metres across, or 0 for all of it. */
export function drawMap(canvas, place, { wide = 0, names = false, opened, cleared, jobs = [], goal } = {}) {
  const wanted = (d) => jobs.some((j) => j.zone === d.id && j.have < j.need);
  const { me } = place, land = place.zone, zone = land.under(me) ?? land, { c, reach, mid } = paint(zone), g = canvas.getContext('2d'), size = canvas.width, across = wide || reach * 2, k = size / across, at = wide ? [me.x, me.z] : mid, P = (x, z) => [(x - at[0]) * k + size / 2, (z - at[1]) * k + size / 2], dot = (x, z, r, color, edge = '#1a1410') => { const [px, pz] = P(x, z); g.beginPath(); g.arc(px, pz, r, 0, 7); g.fillStyle = color; g.fill(); g.lineWidth = 1.5; g.strokeStyle = edge; g.stroke(); }, u = size / (names ? 640 : 200);
  g.clearRect(0, 0, size, size); g.save(); if (wide) { g.beginPath(); g.arc(size / 2, size / 2, size / 2 - 2, 0, 7); g.clip(); g.fillStyle = '#1c1a22'; g.fillRect(0, 0, size, size); } g.imageSmoothingEnabled = true; g.drawImage(c, ...P(mid[0] - reach, mid[1] - reach), reach * 2 * k, reach * 2 * k);
  /** Names keep out of each other's way: one that finds no room is left out. */
  const said = [], tag = (x, z, text, color, up = 12) => {
    if (!names) return; const [px, pz] = P(x, z); g.font = `700 ${12.5 * u}px "Alegreya Sans", sans-serif`; g.textAlign = 'center'; const w = g.measureText(text).width / 2 + 2 * u, h = 12 * u, spot = [-up * u, (up + 9) * u, -(up + 12) * u, (up + 21) * u].find((dy) => said.every((s) => Math.abs(s[0] - px) > s[2] + w || Math.abs(s[1] - (pz + dy)) > h)); if (spot === undefined) return; said.push([px, pz + spot, w]);
    g.lineWidth = 3.5 * u; g.lineJoin = 'round'; g.strokeStyle = '#17131cdd'; g.strokeText(text, px, pz + spot); g.fillStyle = color; g.fillText(text, px, pz + spot);
  };
  if (zone.kind === 'land') { dot(zone.town.x, zone.town.z, 5 * u, '#ffd97a'); tag(zone.town.x, zone.town.z, zone.town.name, '#ffe9b0'); for (const v of zone.villages) { dot(v.x, v.z, 3.6 * u, '#f0e2c0'); tag(v.x, v.z, v.name, '#f0e2c0', 9); } for (const d of zone.dungeons) { const [px, pz] = P(d.x, d.z), done = cleared?.(d.id); g.save(); g.translate(px, pz); g.rotate(Math.PI / 4); g.fillStyle = done ? '#7ad08a' : wanted(d) ? '#ffd23c' : '#c86af0'; g.strokeStyle = '#1a1410'; g.lineWidth = 1.5; g.fillRect(-4 * u, -4 * u, 8 * u, 8 * u); g.strokeRect(-4 * u, -4 * u, 8 * u, 8 * u); g.restore(); if (d.id === goal?.id) { const [gx, gz] = P(d.x, d.z); g.beginPath(); g.arc(gx, gz, 10 * u, 0, 7); g.strokeStyle = '#ffd23c'; g.lineWidth = 2.5 * u; g.stroke(); } tag(d.x, d.z, `${d.name}`, done ? '#b0f0b8' : '#eac4ff'); } }
  else { const e = zone.mouth; dot(e.x, e.z, 4 * u, '#8af0ff'); tag(e.x, e.z, 'Way out', '#c8f8ff'); }
  if (names || wide) for (const f of zone.folk) if (f.role === 'scout' || f.role === 'warden') dot(f.x, f.z, (names ? 2.4 : 3) * u, '#8ad8ff');
  if (me.has('sight')) for (const f of place.foes.all()) if (!land.apart(f, me)) dot(f.x, f.z, (f.kindOf.boss || f.kindOf.big ? 4 : 2.2) * u, '#ff5a4a'); if (opened) for (const q of zone.chests) if (!opened.has(q.id) && Math.hypot(q.x - me.x, q.z - me.z) < 45) dot(q.x, q.z, 2.6 * u, '#ffc23c'); for (const o of place.people.list()) { dot(o.x, o.z, 3.6 * u, '#7af0a0'); tag(o.x, o.z, o.name, '#c0ffd0', 8); }
  const aim = wide && zone.kind === 'land' ? goal ?? zone.dungeons.find(wanted) : null; if (aim && Math.hypot(aim.x - me.x, aim.z - me.z) > wide / 2 - 6) { const a = Math.atan2(aim.z - me.z, aim.x - me.x), r = size / 2 - 11 * u; g.save(); g.translate(size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r); g.rotate(a); g.beginPath(); g.moveTo(8 * u, 0); g.lineTo(-5 * u, 7 * u); g.lineTo(-5 * u, -7 * u); g.closePath(); g.fillStyle = '#ffd23c'; g.strokeStyle = '#1a1410'; g.lineWidth = 2; g.fill(); g.stroke(); g.restore(); }
  const [px, pz] = P(me.x, me.z); g.translate(px, pz); g.rotate(-me.yaw); g.beginPath(); g.moveTo(0, -7 * u); g.lineTo(5 * u, 5.5 * u); g.lineTo(0, 2.6 * u); g.lineTo(-5 * u, 5.5 * u); g.closePath(); g.fillStyle = '#ffffff'; g.strokeStyle = '#1a1410'; g.lineWidth = 1.6; g.fill(); g.stroke(); g.restore();
}
