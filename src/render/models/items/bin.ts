// The Trash Can model.

import type * as THREE from 'three';

import { bevel, cyl, mat, put, sph, torus } from '../parts';

/** Build the Trash Can model: a pedal bin in brushed steel. */
export function buildBin(g: THREE.Group) {
  put(g, cyl(0.2, 0.18, 0.46, 28), mat(0x9aa7b4, 0.28), 0, 0.25, 0);
  put(g, cyl(0.205, 0.205, 0.03, 28), mat(0x2c323a, 0.5), 0, 0.02, 0);
  put(g, torus(0.2, 0.016), mat(0x2c323a, 0.4), 0, 0.485, 0).rotation.x = Math.PI / 2;
  put(g, cyl(0.185, 0.2, 0.03, 28), mat(0xb4bfca, 0.25), 0, 0.5, 0);
  put(g, sph(0.19, 24), mat(0xb4bfca, 0.25), 0, 0.5, 0).scale.y = 0.24;
  put(g, bevel(0.09, 0.02, 0.09, 0.008), mat(0x2c323a, 0.5), 0, 0.03, 0.22);
}
