// The Needle Cabinet model.

import type * as THREE from 'three';

import { bevel, cyl, GLASS, LACQUER, mat, put, rbox, sph, torus, WOOD } from '../parts';
import { BRASS, CORNERS } from './craft';

/** Build the Needle Cabinet model: an apothecary's chest in red lacquer, with twenty little drawers, each labeled, and jars on top. */
export function buildNeedleCabinet(g: THREE.Group) {
  const lacquer = mat(LACQUER, 0.3);
  for (const [sx, sz] of CORNERS) put(g, rbox(0.09, 0.1, 0.09, 0.03), lacquer, sx * 0.38, 0.05, -0.18 + sz * 0.18);
  put(g, rbox(0.88, 1.18, 0.48, 0.025), lacquer, 0, 0.68, -0.18);
  put(g, rbox(0.98, 0.05, 0.56, 0.022), lacquer, 0, 1.295, -0.17);
  put(g, bevel(0.94, 0.035, 0.52, 0.015), mat(BRASS, 0.3), 0, 0.1, -0.18);
  for (let row = 0; row < 5; row++)
    for (let col = 0; col < 4; col++) {
      const [x, y] = [-0.3 + col * 0.2, 0.22 + row * 0.215];
      put(g, bevel(0.178, 0.19, 0.03, 0.012), mat((row + col) % 2 ? 0xb67a48 : 0xa96c3d, 0.4), x, y, 0.068);
      put(g, bevel(0.082, 0.045, 0.008, 0.003), mat(0xf5ead2, 0.8), x, y + 0.045, 0.086);
      put(g, torus(0.02, 0.0055), mat(BRASS, 0.25), x, y - 0.028, 0.092);
      put(g, sph(0.01, 8), mat(BRASS, 0.25), x, y - 0.006, 0.088);
    }
  for (const [x, c, s] of [
    [0.32, 0x86a86b, 1.1],
    [0.18, 0xd9b36a, 0.9],
  ] as const) {
    put(g, cyl(0.055 * s, 0.055 * s, 0.11 * s, 18), mat(c, 0.6), x, 1.33 + 0.055 * s, -0.17);
    put(g, cyl(0.062 * s, 0.062 * s, 0.14 * s, 18), GLASS, x, 1.325 + 0.07 * s, -0.17);
    put(g, cyl(0.05 * s, 0.056 * s, 0.03, 16), mat(WOOD, 0.5), x, 1.33 + 0.15 * s, -0.17);
  }
  for (const [y, z, c] of [
    [1.365, -0.2, 0xf3e6c6],
    [1.365, -0.1, 0xe6d2a4],
    [1.445, -0.15, 0xf3e6c6],
  ] as const) {
    put(g, cyl(0.043, 0.043, 0.46, 16), mat(c, 0.8), -0.17, y, z).rotation.z = Math.PI / 2;
    put(g, cyl(0.0455, 0.0455, 0.05, 16), mat(0xb8364a, 0.7), -0.17, y, z).rotation.z = Math.PI / 2;
  }
}
