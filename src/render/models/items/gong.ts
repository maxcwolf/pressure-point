// The Gong model.

import type * as THREE from 'three';

import { capsule, cyl, LACQUER, mat, put, rbox, sph, torus, WOOD } from '../parts';
import { BRASS, lathe } from './craft';

/** Build the Gong model: a carved red frame with curled ends, and a beaten bronze gong on cords. */
export function buildGong(g: THREE.Group) {
  const wood = mat(LACQUER, 0.32);
  const gold = mat(BRASS, 0.28);
  for (const x of [-0.72, 0.72]) {
    put(g, rbox(0.16, 0.09, 0.62, 0.035), wood, x, 0.045, 0);
    for (const s of [-1, 1]) put(g, sph(0.06, 14), wood, x, 0.07, s * 0.3);
    put(g, cyl(0.045, 0.055, 1.46, 16), wood, x, 0.8, 0);
    for (const y of [0.14, 0.5, 1.4]) put(g, torus(0.052, 0.014), gold, x, y, 0).rotation.x = Math.PI / 2;
    put(g, sph(0.05, 14), gold, x, 1.62, 0);
  }
  put(g, rbox(1.62, 0.1, 0.13, 0.04), wood, 0, 1.53, 0);
  for (const s of [-1, 1]) {
    const curl = put(g, rbox(0.24, 0.08, 0.12, 0.035), wood, s * 0.86, 1.565, 0);
    curl.rotation.z = s * 0.45;
    put(g, sph(0.05, 12), gold, s * 0.945, 1.62, 0);
  }
  put(g, rbox(1.4, 0.05, 0.06, 0.02), wood, 0, 0.2, 0);
  // a bright beaten face inside a dark turned-back rim, with a dark boss in the middle to strike
  const disc = put(
    g,
    lathe(
      'gong-disc',
      [
        [0.53, -0.02],
        [0.52, 0.008],
        [0.4, 0.028],
        [0.2, 0.034],
        [0, 0.03],
      ],
      56,
    ),
    mat(0xe0ac48, 0.3, 0.1),
    0,
    0.86,
    0,
  );
  disc.rotation.x = Math.PI / 2;
  const dark = mat(0x8a6420, 0.3);
  put(g, cyl(0.585, 0.585, 0.012, 48), dark, 0, 0.86, -0.03).rotation.x = Math.PI / 2;
  put(g, torus(0.565, 0.046), dark, 0, 0.86, -0.004);
  for (const r of [0.27, 0.41]) put(g, torus(r, 0.008), mat(0xb98530, 0.3), 0, 0.86, r < 0.3 ? 0.032 : 0.026);
  put(g, sph(0.15, 28), mat(0xa77a2c, 0.28), 0, 0.86, 0.02).scale.z = 0.42;
  for (const x of [-0.3, 0.3]) {
    put(g, cyl(0.013, 0.013, 0.16, 8), mat(0xb8364a, 0.8), x, 1.43, 0);
    put(g, sph(0.026, 10), mat(0xb8364a, 0.8), x, 1.37, 0);
  }
  const beater = put(g, capsule(0.02, 0.56), mat(WOOD, 0.45), 0.61, 0.36, 0.2);
  beater.rotation.z = 0.25;
  put(g, sph(0.09, 18), mat(0xf0e4c8, 0.95), 0.53, 0.66, 0.2).scale.set(1, 0.85, 1);
  put(g, torus(0.05, 0.016), mat(0xb8364a, 0.7), 0.55, 0.585, 0.2).rotation.set(Math.PI / 2, 0.25, 0);
}
