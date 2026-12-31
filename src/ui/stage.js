// A small stage on which a hero is shown, while they are made or picked.
import * as THREE from 'three';
import { createPost } from '../art/post.js';
import { createCharacter, loadLook } from '../art/character.js';
import { createFrame, createProps } from '../view/frame.js';

/** What stands around: a camp at the edge of a wood. */
function camp() {
  const list = [], put = (kind, x, z, more = {}) => list.push({ kind, x, y: 0, z, yaw: (x * 7.3 + z * 3.1) % 6.28, scale: 1, seed: Math.abs(Math.round(x + z)) % 3, ...more });
  for (const [x, z, s] of [[-7, -9, 1], [8.5, -10, 1.1], [-13, -14, 1.2], [15, -15, 1.2], [1, -17, 1.15]]) put('oak', x, z, { scale: s });
  for (const [x, z, s] of [[-4, -13, 1.1], [5, -14, 1.3], [-10, -5, 1], [12, -6, 1.1], [-17, -9, 1.3], [19, -10, 1.3], [-22, -18, 1.4], [9, -20, 1.5], [-8, -21, 1.5]]) put('pine', x, z, { scale: s });
  put('house', 4.6, -6.6, { yaw: -0.45, seed: 1 }); put('lantern', 2.1, -2.6, { yaw: 0.4 }); put('lantern', -3, -3.4, { yaw: 2 }); put('campfire', -2.9, -1.3); put('log', -4.3, -2, { yaw: 1.2, scale: 0.6 }); put('barrel', 2.9, -4.1, { scale: 0.9 }); put('barrel', 3.5, -3.6, { scale: 0.7 });
  for (const [x, z, k, s] of [[-1.9, -4.6, 'bush', 0.9], [1.6, -5.4, 'bush', 0.8], [-5.4, -4, 'mushroom', 1.3], [6.8, -3.4, 'bush', 1], [-7.5, -3, 'boulder', 1.2], [3.6, -1.4, 'mushroom', 0.8], [-1.6, -2.4, 'boulder', 0.45], [8, -5, 'boulder', 0.9]]) put(k, x, z, { scale: s, look: k === 'boulder' ? 'moss' : undefined });
  return createProps(list).group;
}

export function createStage(renderer) {
  const post = createPost(renderer), { scene, prepare } = createFrame(renderer, { moodAt: () => ({ share: { meadow: 1 }, snowing: 0, burning: 0, leaves: 0, dust: 0 }) }), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(80, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#7c8f56', roughness: 1 })), plate = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.4, 0.16, 48), new THREE.MeshStandardMaterial({ color: '#8d857a', roughness: 0.85 })); ground.position.y = -0.16; plate.position.y = -0.08; for (const m of [ground, plate]) m.receiveShadow = true; plate.castShadow = true; scene.add(ground, plate, camp());
  const f = { kind: 'player', weapon: 0, combo: 0, x: 0, y: 0, z: 0, yaw: 0, speed: 0, vy: 0, grounded: true, airJumps: 0, attackTime: -1, blockedFlash: 0, charge: 0, domeless: 0, stun: 0, down: 0, stats: { downTime: 3 }, freeze: 0, hearts: 5, dash: 0, spin: 0, act: null, actTime: 0, actOut: -1 };
  let on = false, figure = null, shown = '', turn = Math.PI + 0.35, size = [1, 1], last = 0, time = 0, wait = 3, tall = 1.5, swing = false;
  const stage = {
    side: 0, async show(look, cheer = false) { const text = JSON.stringify(look); if (text === shown) return; shown = text; await loadLook(look); if (text !== shown) return; const next = createCharacter(look); if (figure) { scene.remove(figure.root); figure.dispose(); } figure = next; f.weapon = figure.look.weapon; scene.add(figure.root); if (cheer) { swing = true; wait = 0; } },
    turn(by) { turn += by; }, get on() { return on; },
    start(x, y) { size = [x, y]; post.resize(x, y, 1); camera.aspect = x / y; if (on) return; on = true; last = performance.now(); requestAnimationFrame(tick); }, stop() { on = false; }, hide() { if (figure) { scene.remove(figure.root); figure.dispose(); } figure = null; shown = ''; },
  };
  function tick(now) {
    if (!on) return; requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt; wait -= dt;
    if (figure) { if (wait < 0 && f.attackTime < 0) { f.attackTime = 0; f.combo = swing ? 2 : Math.floor(Math.random() * 3); swing = false; wait = 6 + Math.random() * 5; } if (f.attackTime >= 0 && (f.attackTime += dt) > 1) f.attackTime = -1; f.yaw = turn; figure.pose(f, dt, time); figure.root.rotation.y = turn; tall += (figure.tall - tall) * Math.min(1, dt * 6); }
    const wide = camera.aspect > 1.05, d = (wide ? 3.6 : 5.4) + tall * 1.3, mid = tall * 0.52; camera.setViewOffset(size[0], size[1], wide ? -size[0] * stage.side : 0, wide ? 0 : size[1] * 0.24, size[0], size[1]); camera.position.set(0, mid + 0.55, d); camera.lookAt(0, mid, 0); camera.updateProjectionMatrix();
    prepare(camera, { x: 0, y: 0, z: 0 }, dt, size[1]); post.view(0, 0, ...size); renderer.clear(); renderer.render(scene, camera); post.show();
  }
  return stage;
}
