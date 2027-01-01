// See-through figures: whoever hides, and the spirits of ancestors. The whole figure fades as one, with nothing of its inside showing.
import * as THREE from 'three';

/** Writes how far away something is and draws nothing, so that only the outside of a see-through figure is seen. */
const depth = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); depth.side = THREE.DoubleSide;
const tints = new THREE.Color();

function thin(mesh, tint) {
  const was = mesh.material, m = was.clone(); m.onBeforeCompile = was.onBeforeCompile; m.customProgramCacheKey = was.customProgramCacheKey; m.transparent = true; m.depthWrite = false;
  if (tint && m.emissive) { m.color.copy(tints.set(tint)).lerp(new THREE.Color('#ffffff'), 0.25); m.emissive.set(tint); m.emissiveIntensity = 0.16; }
  const front = mesh.isSkinnedMesh ? new THREE.SkinnedMesh(mesh.geometry, depth) : new THREE.Mesh(mesh.geometry, depth); if (mesh.isSkinnedMesh) front.bind(mesh.skeleton, mesh.bindMatrix); front.frustumCulled = mesh.frustumCulled; front.renderOrder = 1; front.userData.veil = true; front.raycast = () => {};
  mesh.add(front); const order = mesh.renderOrder; mesh.renderOrder = 2; mesh.material = m; return { mesh, was, m, front, order, shadow: mesh.castShadow };
}

/**
 * Makes a figure see-through, or whole again. share: how much of it is seen, 1 for all of it. Call it each frame; it costs nothing while nothing changes.
 * tint: a colour that shines through, for spirits.
 */
export function veil(root, share, tint = null) {
  let v = root.userData.veiled; if (share > 0.995) { if (v) { for (const p of v) { p.mesh.material = p.was; p.mesh.renderOrder = p.order; p.front.removeFromParent(); p.m.dispose(); } root.userData.veiled = null; } return; }
  if (!v) { const list = []; root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.userData.veil && !o.material.transparent && !o.material.isShaderMaterial && !Array.isArray(o.material)) list.push(o); }); v = root.userData.veiled = list.map((o) => thin(o, tint)); }
  for (const p of v) { p.m.opacity = share; if (p.front.geometry !== p.mesh.geometry) p.front.geometry = p.mesh.geometry; } // what is far away has simpler shapes
}
/** One step of a fade towards how much should be seen. Keeps it on the figure. */
export function fadeTo(root, goal, dt, tint) { const d = root.userData, now = d.share ?? goal, next = now + Math.sign(goal - now) * Math.min(Math.abs(goal - now), dt * 2.6); d.share = next; veil(root, next, tint); }
/** What spirits look like. */
export const SPIRIT = [0.55, '#8cc4ff'];
