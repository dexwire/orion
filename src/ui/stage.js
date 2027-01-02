// A small stage on which a hero is shown, while they are made or picked.
import * as THREE from 'three';
import { createPost } from '../art/post.js';
import { createCharacter, loadLook, plainLook } from '../art/character.js';
import { foeAct } from '../art/manner.js';
import { createRockMonster } from '../art/rockmonster.js';
import { foeById, lookOf } from '../rules/foes.js';
import { likeOf, stoneOf } from '../world/biomes.js';
import { MOODS, createFrame, createProps } from '../view/frame.js';

/** What stands around: a camp at the edge of a wood. */
function camp() {
  const list = [], put = (kind, x, z, more = {}) => list.push({ kind, x, y: 0, z, yaw: (x * 7.3 + z * 3.1) % 6.28, scale: 1, seed: Math.abs(Math.round(x + z)) % 3, ...more });
  for (const [x, z, s] of [[-7, -9, 1], [8.5, -10, 1.1], [-13, -14, 1.2], [15, -15, 1.2], [1, -17, 1.15]]) put('oak', x, z, { scale: s });
  for (const [x, z, s] of [[-4, -13, 1.1], [5, -14, 1.3], [-10, -5, 1], [12, -6, 1.1], [-17, -9, 1.3], [19, -10, 1.3], [-22, -18, 1.4], [9, -20, 1.5], [-8, -21, 1.5]]) put('pine', x, z, { scale: s });
  put('house', 4.6, -6.6, { yaw: -0.45, seed: 1 }); put('lantern', 2.1, -2.6, { yaw: 0.4 }); put('lantern', -3, -3.4, { yaw: 2 }); put('campfire', -2.9, -1.3); put('log', -4.3, -2, { yaw: 1.2, scale: 0.6 }); put('barrel', 2.9, -4.1, { scale: 0.9 }); put('barrel', 3.5, -3.6, { scale: 0.7 });
  for (const [x, z, k, s] of [[-1.9, -4.6, 'bush', 0.9], [1.6, -5.4, 'bush', 0.8], [-5.4, -4, 'mushroom', 1.3], [6.8, -3.4, 'bush', 1], [-7.5, -3, 'boulder', 1.2], [3.6, -1.4, 'mushroom', 0.8], [-1.6, -2.4, 'boulder', 0.45], [8, -5, 'boulder', 0.9]]) put(k, x, z, { scale: s, look: k === 'boulder' ? 'moss' : undefined });
  return createProps(list).group;
}

/** The ground of each kind of land, and what stands on it. */
const LANDS = {
  meadow: ['#7c8f56'], forest: ['#5f7a3f'], swamp: ['#5a6340', [['deadtree', 1], ['pine', 0.8], ['boulder', 1, 'moss'], ['mushroom', 1.4], ['log', 0.8]]], snow: ['#dfe8f2', [['snowpine', 1.1], ['snowpine', 1.4], ['boulder', 1.1], ['deadtree', 0.8]]],
  desert: ['#d9b577', [['cactus', 1.1], ['boulder', 1.2], ['drybush', 1], ['bones', 0.9], ['cactus', 0.8]]], canyon: ['#b8683e', [['boulder', 1.8], ['drybush', 1], ['boulder', 1], ['deadtree', 0.8]]], volcano: ['#4a3f40', [['deadtree', 1], ['boulder', 1.4], ['basalt', 1], ['deadtree', 0.8]]],
  blossom: ['#8ea060', [['tree', 1.1, 'blossom'], ['bush', 1, 'blossom'], ['oak', 0.9, 'blossom'], ['bush', 0.8, 'blossom']]], autumn: ['#9a7236', [['oak', 1, 'autumn'], ['bush', 1, 'autumn'], ['tree', 1.1, 'autumn'], ['mushroom', 1.3]]], jungle: ['#3f7030', [['palm', 1], ['bush', 1.3, 'jungle'], ['oak', 1, 'jungle'], ['palm', 1.2]]],
  savanna: ['#b89a48', [['tree', 1], ['drybush', 1.2], ['boulder', 1.1], ['drybush', 0.9]]], roots: ['#5f4a30', [['stump', 1.2], ['mushroom', 1.6], ['boulder', 1], ['stump', 0.8]]], gloom: ['#565c56', [['deadtree', 1.1], ['boulder', 1], ['deadtree', 0.8], ['drybush', 1], ['bones', 0.9]]],
  icecave: ['#9fc4e0', [['icespikes', 1.1], ['boulder', 1.3], ['icespikes', 0.8]]], magma: ['#3a2c2a', [['basalt', 1.1], ['boulder', 1.4], ['basalt', 0.8]]], goldmine: ['#6a5038', [['boulder', 1.4], ['barrel', 1], ['boulder', 0.9], ['lantern', 1]]], grotto: ['#4a6a62', [['boulder', 1.3], ['mushroom', 1.6], ['boulder', 0.8]]],
  shrooms: ['#4f6a5c', [['giantshroom', 0.7], ['glowshroom', 1.4], ['mushroom', 1.6], ['giantshroom', 0.5]]], crystal: ['#5a4f86', [['boulder', 1.4], ['glowshroom', 1.3], ['boulder', 0.9]]], crypt: ['#4c5058', [['lantern', 1], ['boulder', 1], ['deadtree', 0.9], ['bones', 1]]],
};
const CAVES = { icecave: 'icecave', magma: 'magma', goldmine: 'goldmine', grotto: 'grotto', shrooms: 'shrooms', crystal: 'crystal', crypt: 'crypt', roots: 'roots' };
const STONES = { snow: 'snow', icecave: 'snow', volcano: 'volcano', magma: 'volcano', desert: 'desert', canyon: 'canyon', gloom: 'volcano' };
function wild(kinds, land) {
  const list = []; for (let i = 0; i < 26; i++) { const [kind, scale, look] = kinds[i % kinds.length], a = -Math.PI / 2 + ((i * 0.618) % 1 - 0.5) * 2.7, d = 7 + ((i * 7.3) % 21); list.push({ kind, x: Math.cos(a) * d * 1.15, y: 0, z: Math.sin(a) * d, yaw: i * 2.4, scale: scale * (0.85 + ((i * 3) % 5) * 0.09), seed: i % 2, tall: 2 + (i % 3), look: kind === 'boulder' ? STONES[land] ?? 'moss' : look }); } return createProps(list).group;
}

export function createStage(renderer) {
  let land = 'meadow'; const share = () => (CAVES[land] ? { [MOODS[CAVES[land]] ? CAVES[land] : 'tunnel']: 0.55, meadow: 0.45 } : { [land]: 1 });
  const post = createPost(renderer), { scene, prepare } = createFrame(renderer, { moodAt: () => ({ share: share(), snowing: land === 'snow' ? 0.6 : 0, burning: likeOf(land) === 'volcano' || land === 'magma' ? 0.6 : 0, leaves: 0, dust: 0 }) }), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(80, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#7c8f56', roughness: 1 })), plate = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.4, 0.16, 48), new THREE.MeshStandardMaterial({ color: '#8d857a', roughness: 0.85 })); ground.position.y = -0.16; plate.position.y = -0.08; for (const m of [ground, plate]) m.receiveShadow = true; plate.castShadow = true; const around = new Map([['meadow', camp()]]); scene.add(ground, plate, around.get('meadow'));
  const blank = () => ({ kind: 'player', weapon: 0, combo: 0, x: 0, y: 0, z: 0, yaw: 0, speed: 0, vy: 0, grounded: true, airJumps: 0, attackTime: -1, blockedFlash: 0, charge: 0, domeless: 0, stun: 0, down: 0, stats: { downTime: 3, windup: 0.5, active: 0.2, recover: 0.4 }, freeze: 0, hearts: 9, dash: 0, dashKind: 'dash', dashX: 0, dashZ: 0, spin: 0, act: null, actTime: 0, actOut: -1, pushX: 0, pushZ: 0, taunter: null });
  let f = { ...blank(), hearts: 5 }, on = false, figure = null, shown = '', turn = Math.PI + 0.35, size = [1, 1], last = 0, time = 0, wait = 3, tall = 1.5, swing = false, foe = null, move = null, dark = null;
  const black = new THREE.MeshBasicMaterial({ color: '#0b100e', fog: false });
  /** What cannot be known yet is only a shape. */
  const veil = (yes) => { if (!figure || dark === yes) return; dark = yes; figure.root.traverse((o) => { if (!o.isMesh) return; o.own ??= o.material; o.material = yes ? black : o.own; }); };
  const put = (next, scale = 1) => { if (figure) { scene.remove(figure.root); veil(false); figure.dispose?.(); } figure = next; dark = null; figure.root.scale.multiplyScalar(scale); figure.size = scale; scene.add(figure.root); };
  let arrived; const stage = {
    side: 0, ready: new Promise((r) => { arrived = r; }), async show(look, cheer = false) { stage.land('meadow'); const text = JSON.stringify(look); if (text === shown) return; shown = text; await loadLook(look); if (text !== shown) return; foe = move = null; f = { ...blank(), hearts: 5 }; put(createCharacter(look)); arrived(); f.weapon = figure.look.weapon; if (cheer) { swing = true; wait = 0; } },
    /** One of the foes, at home. hidden: only its shape can be seen. */
    async showFoe(id, seed, at, hidden) {
      stage.land(at); const text = `${id} ${seed} ${at}`; if (text === shown) { veil(hidden); return; } shown = text; const k = foeById(id); let next, weapon = 0;
      if (k.rock) next = createRockMonster(seed % 3, k.world ? 'end' : stoneOf(at), k.boss ? id : null); else { const look = plainLook(lookOf(id, seed)); weapon = look.weapon ?? 0; await loadLook(look); if (text !== shown) return; next = createCharacter(look); }
      foe = k; move = null; turn = Math.PI + 0.35; f = { ...blank(), kind: k.rock ? 'rock' : 'foe', type: id, kindOf: k, weapon, boss: k.boss }; if (k.boss && k.rock) f.figure = { move: null, left: 0, total: 1, tired: 0, ram: false, awake: true, most: 9 }; put(next, k.scale ?? 1); tall = heightOf(); veil(hidden);
    },
    /** Shows one of its attacks. */
    act([name, , before, , , more], id) { if (!foe || dark || f.type !== id) return; move = { name, wait: before, t: 0 }; Object.assign(f, { attackTime: -1, act: null, actTime: 0, actOut: -1, stats: { downTime: 1.6, windup: before, active: 0.18, recover: 0.4 }, combo: ['slam', 'leap', 'ring'].includes(name) ? 2 : f.combo === 0 ? 1 : 0 }); f.act = foeAct(name, more, f.weapon); if (!f.act || foe.rock) f.attackTime = 0; if (f.figure) Object.assign(f.figure, { move: name === 'ring' || name === 'leap' ? 'ring' : 'slam', left: before + 0.25, total: before }); },
    land(name) { if (!LANDS[name]) name = 'meadow'; if (name === land && around.has(name === 'forest' ? 'meadow' : name)) return; land = name; const key = name === 'forest' ? 'meadow' : name; if (!around.has(key)) { const g = wild(LANDS[key][1], key); around.set(key, g); scene.add(g); } for (const [k, g] of around) g.visible = k === key; ground.material.color.set(LANDS[name][0]); },
    turn(by) { turn += by; }, get on() { return on; },
    start(x, y) { stage.fit(x, y); if (on) return; on = true; last = performance.now(); requestAnimationFrame(tick); }, stop() { on = false; }, hide() { if (figure) { scene.remove(figure.root); veil(false); figure.dispose?.(); } figure = null; shown = ''; foe = move = null; },
    fit(x, y) { if (x === size[0] && y === size[1]) return; size = [x, y]; post.resize(x, y, 1); camera.aspect = x / y; }, frame,
  };
  const heightOf = () => (foe ? (foe.rock ? 2.18 : figure.tall ?? 1.55) * (foe.scale ?? 1) : figure.tall);
  function tick(now) { if (!on) return; requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; frame(dt); }
  function frame(dt) {
    time += dt; wait -= dt;
    if (figure) {
      if (move) { move.t += dt; if (f.attackTime >= 0) f.attackTime = move.t; if (f.act) { f.actTime = move.t; f.actOut = move.t >= move.wait ? move.t - move.wait : -1; } if (f.figure) f.figure.left = Math.max(0, move.wait + 0.25 - move.t); f.hop = move.name === 'leap' && move.t > move.wait * 0.45 ? Math.max(0, Math.sin(Math.min(1, (move.t - move.wait * 0.45) / (move.wait * 0.55)) * Math.PI)) * 1.1 : 0; if (move.t > move.wait + 0.75) { move = null; Object.assign(f, { attackTime: -1, act: null, actOut: -1, hop: 0 }); } }
      else if (!foe) { if (wait < 0 && f.attackTime < 0) { f.attackTime = 0; f.combo = swing ? 2 : Math.floor(Math.random() * 3); swing = false; wait = 6 + Math.random() * 5; } if (f.attackTime >= 0 && (f.attackTime += dt) > 1) f.attackTime = -1; }
      f.yaw = turn; figure.pose(f, dt, time); figure.root.position.set(0, f.hop ?? 0, 0); figure.root.rotation.y = turn; tall += (heightOf() - tall) * Math.min(1, dt * 6);
    }
    const wideFoot = foe ? Math.max(1, (foe.scale ?? 1) * (foe.rock ? 1.25 : 1)) : 1; plate.scale.set(wideFoot, 1, wideFoot);
    const wide = camera.aspect > 1.05, d = (wide ? 3.6 : 5.4) + tall * (foe?.rock ? 2.9 : 1.3 + 1.2 * ((foe?.scale ?? 1) - 1)), mid = tall * 0.52; camera.setViewOffset(size[0], size[1], wide ? -size[0] * stage.side : 0, wide ? 0 : size[1] * 0.24, size[0], size[1]); camera.position.set(0, mid + 0.55, d); camera.lookAt(0, mid, 0); camera.updateProjectionMatrix();
    prepare(camera, { x: 0, y: 0, z: 0 }, dt, size[1]); post.view(0, 0, ...size); renderer.clear(); renderer.render(scene, camera); post.show();
  }
  return stage;
}
