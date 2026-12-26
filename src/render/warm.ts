// Building, ahead of time, the shader programs of what is drawn only now and then.

import type * as THREE from 'three';

/**
 * Build the programs of everything under some objects of a scene, and of their shadows, by drawing one frame with all of
 * it showing, wherever the camera looks and whatever hides it, for the next frame to be drawn over. three.js's own
 * `compile` would do but for the light indoors (`indoor-light.ts`): it takes no notice of a grid of light probes, so what
 * it built would be built again, in the middle of play, the first time it was drawn.
 */
export function warm(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  roots: readonly THREE.Object3D[],
) {
  const shown = new Map<{ visible: boolean }, boolean>();
  const uncut: THREE.Object3D[] = [];
  /** Show an object or a material, noting how it was. */
  const show = (o: { visible: boolean }) => {
    if (!shown.has(o)) shown.set(o, o.visible);
    o.visible = true;
  };
  for (const root of roots)
    root.traverse((o) => {
      show(o);
      for (const m of [(o as Partial<THREE.Mesh>).material ?? []].flat()) show(m);
      if (o.frustumCulled) uncut.push(o);
      o.frustumCulled = false;
    });
  renderer.render(scene, camera);
  for (const [o, visible] of shown) o.visible = visible;
  for (const o of uncut) o.frustumCulled = true;
}
