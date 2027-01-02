// A pillar of golden light over whoever the hero should go to next: the quest giver of the newest open land.
import * as THREE from 'three';

export function createBeacon(scene) {
  const pillar = new THREE.CylinderGeometry(0.45, 0.45, 1, 12, 1, true).translate(0, 0.5, 0), ring = new THREE.RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2), fade = []; for (let i = 0; i < pillar.attributes.position.count; i++) { const v = pillar.attributes.position.getY(i) > 0.5 ? 0 : 0.8; fade.push(v, v, v); } pillar.setAttribute('color', new THREE.Float32BufferAttribute(fade, 3));
  const look = (more) => new THREE.MeshBasicMaterial({ color: '#ffc83c', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, ...more }), beam = new THREE.Mesh(pillar, look({ vertexColors: true })), around = new THREE.Mesh(ring, look()), root = new THREE.Group(); beam.scale.y = 70; beam.position.y = 2.4; around.position.y = 0.4; root.add(beam, around); root.visible = false; scene.add(root); let who = null;
  return {
    /** who: { x, y, z } or null. */
    show(next) { who = next; root.visible = !!who; },
    update(me, time) { if (!who) return; root.position.set(who.x, who.y, who.z); const far = Math.hypot(who.x - me.x, who.z - me.z), wide = Math.max(1, far / 35), t = (time * 0.5) % 1; beam.scale.x = beam.scale.z = wide; beam.material.opacity = (0.55 + Math.sin(time * 3) * 0.1) * Math.min(1, Math.max(0.25, far / 14)); around.scale.setScalar(0.7 + t * 1.5); around.material.opacity = 0.8 * (1 - t); },
    dispose() { scene.remove(root); pillar.dispose(); ring.dispose(); beam.material.dispose(); around.material.dispose(); },
  };
}
