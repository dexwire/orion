// Things that fly: slingshot stones, magic balls and bombs. Reads world.shots, never changes them.
import * as THREE from 'three';
import { flat } from './post.js';
import { Kit, ball, boulder, limb, ring, rod } from './kit.js';

/** A round bomb with a brass cap and a lit fuse. Radius 1. Gimpers also carries and holds these. */
export function bombKit(scale = 1) {
  return new Kit()
    .add(ball(20, 14), '#3a3644', { scale, finish: 'gloss' })
    .add(ring(0.98 * scale, 0.09 * scale), '#d3cf45', { rot: [Math.PI / 2, 0, 0] })
    .add(rod(0.3 * scale, 0.36 * scale, 0.3 * scale, 12), '#d9a441', { at: [0, 1.02 * scale, 0], finish: 'metal' })
    .add(limb([[0, 1.1, 0], [0.08, 1.4, 0], [0.32, 1.58, 0]].map((p) => p.map((v) => v * scale)), [0.08 * scale, 0.07 * scale, 0.06 * scale], 6), '#d8c394')
    .add(ball(8, 6), '#ffb13c', { at: [0.34 * scale, 1.62 * scale, 0], scale: 0.17 * scale, finish: 'glow' });
}

const MODELS = {
  stone: () => new Kit().add(boulder(5, 1, 0.3), '#b9b2a4', { scale: 0.13, finish: 'stone' }).build({}, false),
  bomb: () => bombKit(0.24).build(),
  magic() {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), flat(new THREE.MeshBasicMaterial({ color: '#e2fdff' }), 2)));
    const halo = flat(new THREE.MeshBasicMaterial({ color: '#2fd6c8', transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }), 1.8);
    for (const size of [0.2, 0.28]) group.add(new THREE.Mesh(new THREE.SphereGeometry(size, 16, 12), halo));
    return group;
  },
};

export function createShots(scene, effects) {
  const shown = new Map(); // shot -> model
  const spare = { stone: [], magic: [], bomb: [] };
  return {
    update(shots, seconds) {
      for (const [shot, model] of shown) {
        if (shots.includes(shot)) continue;
        model.visible = false;
        spare[shot.kind].push(model);
        shown.delete(shot);
      }
      for (const shot of shots) {
        if (!shown.has(shot)) {
          const model = spare[shot.kind].pop() ?? MODELS[shot.kind]();
          model.visible = true;
          scene.add(model);
          shown.set(shot, model);
        }
        const model = shown.get(shot);
        model.position.set(shot.x, shot.y, shot.z);
        if (shot.kind === 'magic') model.scale.setScalar(1 + Math.sin(seconds * 30 + shot.age * 9) * 0.15);
        else model.rotation.set(shot.age * -9, 0, shot.age * 3);
        effects.trail(shot);
      }
    },
  };
}
