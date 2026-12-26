// The Singing Bowls model.

import type * as THREE from 'three';

import { bevel, capsule, mat, put, sph, torus, WOOD } from '../parts';
import { BRASS, lathe } from './craft';

/** Build the Singing Bowls model: five beaten bowls, open at the top, each on a tasseled cushion on a fringed cloth. */
export function buildSingingBowls(g: THREE.Group) {
  const cloth = mat(0x2f7480, 0.92);
  put(g, bevel(0.9, 0.024, 0.8, 0.01), cloth, 0, 0.012, 0);
  put(g, bevel(0.78, 0.026, 0.68, 0.01), mat(0xe6b866, 0.92), 0, 0.0135, 0);
  put(g, bevel(0.72, 0.028, 0.62, 0.01), cloth, 0, 0.015, 0);
  for (let i = 0; i < 15; i++)
    for (const s of [-1, 1])
      put(g, capsule(0.009, 0.035), mat(0xe6b866, 0.9), s * 0.468, 0.01, -0.35 + i * 0.05).rotation.z = Math.PI / 2;
  const bowlShape = lathe(
    'singing-bowl',
    [
      [0, 0],
      [0.5, 0.02],
      [0.86, 0.26],
      [0.98, 0.62],
      [1.0, 0.8],
      [0.94, 0.82],
      [0.9, 0.6],
      [0.76, 0.3],
      [0, 0.12],
    ],
    32,
  );
  for (const [x, z, r] of [
    [0, -0.22, 0.17],
    [-0.27, -0.06, 0.13],
    [0.27, -0.06, 0.13],
    [-0.15, 0.16, 0.09],
    [0.15, 0.16, 0.09],
  ] as const) {
    put(g, sph(r * 0.92, 18), mat(0xa8323e, 0.9), x, 0.045, z).scale.y = 0.3;
    put(g, torus(r * 0.86, 0.012), mat(BRASS, 0.5), x, 0.048, z).rotation.x = Math.PI / 2;
    put(g, bowlShape, mat(0xcf9a44, 0.24), x, 0.07, z).scale.setScalar(r);
    put(g, torus(r * 0.965, r * 0.05), mat(0x9a6f24, 0.25), x, 0.07 + r * 0.45, z).rotation.x = Math.PI / 2;
  }
  put(g, capsule(0.018, 0.24), mat(WOOD, 0.45), 0.02, 0.05, 0.34).rotation.z = Math.PI / 2;
  put(g, capsule(0.032, 0.07), mat(0xb0483f, 0.95), 0.15, 0.056, 0.34).rotation.z = Math.PI / 2;
  // the healer's cushion, just past the front of the cloth: tufted, with piping round it
  const seat = mat(0xe8b04a, 0.92);
  put(g, sph(0.24, 24), seat, 0, 0.075, 0.62).scale.y = 0.38;
  put(g, torus(0.236, 0.013), mat(0xb8742c, 0.8), 0, 0.075, 0.62).rotation.x = Math.PI / 2;
  put(g, sph(0.02, 10), mat(0xb8742c, 0.8), 0, 0.163, 0.62);
}
