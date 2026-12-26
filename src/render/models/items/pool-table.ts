// The Pool Table model.

import type * as THREE from 'three';

import { bevel, cyl, mat, put, rbox, sph, torus, WHITE, WOOD_DARK } from '../parts';
import { BRASS, lathe } from './craft';

/** Build the Pool Table model: carved legs, a rail with inlaid sights, cushions, leather pockets and two cues. */
export function buildPoolTable(g: THREE.Group) {
  const wood = mat(WOOD_DARK, 0.32);
  const cloth = mat(0x2f8a5a, 0.95);
  for (const x of [-0.78, 0.78])
    for (const z of [-0.3, 0.3])
      put(
        g,
        lathe('pool-leg', [
          [0, 0],
          [0.05, 0],
          [0.06, 0.03],
          [0.035, 0.08],
          [0.06, 0.2],
          [0.085, 0.36],
          [0.05, 0.44],
          [0.09, 0.5],
          [0.09, 0.6],
          [0, 0.6],
        ]),
        wood,
        x,
        0,
        z,
      );
  put(g, rbox(1.8, 0.14, 0.8, 0.03), wood, 0, 0.64, 0);
  for (const s of [-1, 1]) {
    put(g, rbox(1.94, 0.1, 0.12, 0.035), wood, 0, 0.745, s * 0.405);
    put(g, rbox(0.12, 0.1, 0.86, 0.035), wood, s * 0.91, 0.745, 0);
    for (const x of [-0.42, 0.42]) put(g, rbox(0.74, 0.05, 0.045, 0.018), cloth, x, 0.772, s * 0.34);
    put(g, rbox(0.045, 0.05, 0.56, 0.018), cloth, s * 0.845, 0.772, 0);
    for (let i = 0; i < 7; i++)
      if (i !== 3) put(g, sph(0.009, 8), mat(0xf6efdc, 0.3), -0.66 + i * 0.22, 0.797, s * 0.41).scale.y = 0.3;
  }
  put(g, bevel(1.74, 0.03, 0.72, 0.008), cloth, 0, 0.75, 0);
  for (const x of [-0.85, 0, 0.85])
    for (const s of [-1, 1]) {
      const z = s * (x ? 0.35 : 0.372);
      put(g, cyl(0.055, 0.05, 0.014, 20), mat(0x15171b, 0.95), x, 0.79, z);
      put(g, torus(0.056, 0.013), mat(BRASS, 0.35), x, 0.795, z).rotation.x = Math.PI / 2;
    }
  for (const [x, z, c] of [
    [0.45, 0, WHITE],
    [-0.3, 0.05, 0xe5484d],
    [-0.42, -0.08, 0xf2c14e],
    [-0.46, 0.1, 0x3f7fb5],
    [-0.36, -0.16, 0x7a4f9a],
    [-0.52, 0.0, 0x1d1f24],
    [0.12, -0.2, 0xf08a4b],
    [0.62, 0.17, 0x2f8f6c],
  ] as const) {
    put(g, sph(0.04, 20), mat(c, 0.08), x, 0.803, z);
    if (c !== WHITE) put(g, sph(0.0165, 12), mat(WHITE, 0.15), x + 0.008, 0.829, z + 0.012);
  }
  for (const [z, turn] of [
    [0.24, 0.06],
    [0.3, -0.02],
  ] as const) {
    put(g, cyl(0.009, 0.017, 1.1, 12), mat(0xe2b877, 0.3), 0.2, 0.795, z).rotation.set(0, turn, Math.PI / 2);
    put(g, cyl(0.0175, 0.019, 0.3, 12), mat(0x2b2224, 0.35), 0.62, 0.795, z - Math.sin(turn) * 0.42).rotation.set(
      0,
      turn,
      Math.PI / 2,
    );
  }
}
