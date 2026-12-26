// The Herbal Tea Station model.

import type * as THREE from 'three';

import { bevel, capsule, cyl, DARK, mat, put, rbox, sph, torus, WHITE, WOOD, WOOD_DARK } from '../parts';
import { BRASS, lathe } from './craft';

/** Build the Herbal Tea Station model: paneled doors, a stone top, a copper urn that shines, cups on a tray and jars of leaves. */
export function buildTeaStation(g: THREE.Group) {
  put(g, rbox(0.86, 0.72, 0.6, 0.035), mat(0x2f6b52, 0.5), 0, 0.42, 0);
  put(g, rbox(0.82, 0.08, 0.56, 0.02), mat(0x23503d, 0.6), 0, 0.04, 0);
  for (const x of [-0.2, 0.2]) {
    put(g, bevel(0.36, 0.54, 0.03, 0.014), mat(0x3b8064, 0.5), x, 0.42, 0.3);
    put(g, bevel(0.26, 0.42, 0.02, 0.01), mat(0x2f6b52, 0.5), x, 0.42, 0.318);
    put(g, sph(0.02, 12), mat(BRASS, 0.3), x - Math.sign(x) * 0.13, 0.46, 0.335);
  }
  put(g, rbox(0.94, 0.055, 0.68, 0.025), mat(0xefe8dc, 0.24), 0, 0.805, 0);
  const copper = mat(0xc9733e, 0.26);
  put(
    g,
    lathe('tea-urn', [
      [0, 0],
      [0.1, 0],
      [0.11, 0.02],
      [0.08, 0.05],
      [0.13, 0.1],
      [0.15, 0.2],
      [0.12, 0.3],
      [0.09, 0.32],
      [0.1, 0.335],
      [0.05, 0.38],
      [0.02, 0.4],
      [0.0, 0.42],
    ]),
    copper,
    -0.22,
    0.83,
    -0.08,
  );
  put(g, sph(0.022, 12), mat(DARK, 0.4), -0.22, 1.26, -0.08);
  put(g, capsule(0.013, 0.07), mat(BRASS, 0.3), -0.22, 0.92, 0.07).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) put(g, torus(0.045, 0.012), mat(BRASS, 0.3), -0.22 + s * 0.16, 1.04, -0.08);
  put(g, bevel(0.38, 0.02, 0.26, 0.009), mat(WOOD_DARK, 0.45), 0.2, 0.842, 0.12);
  for (let i = 0; i < 6; i++)
    put(g, cyl(0.036, 0.026, 0.055, 14), mat(WHITE, 0.3), 0.08 + (i % 3) * 0.12, 0.88, 0.07 + Math.floor(i / 3) * 0.11);
  for (const [i, c] of [0x8ab17d, 0xe9c46a, 0xe08a4f].entries()) {
    put(g, cyl(0.05, 0.05, 0.12, 16), mat(c, 0.35), 0.06 + i * 0.13, 0.89, -0.2);
    put(g, cyl(0.053, 0.053, 0.025, 16), mat(WOOD, 0.5), 0.06 + i * 0.13, 0.962, -0.2);
  }
  // set back on its tile, as the game's own is, to leave room for whoever is pouring
  for (const part of g.children) part.position.z -= 0.12;
}
