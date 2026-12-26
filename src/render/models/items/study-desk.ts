// The Study Desk model.

import type * as THREE from 'three';

import { bevel, capsule, cyl, mat, put, sph, torus, WOOD } from '../parts';
import { BRASS, CORNERS, deskChair, TEAL } from './craft';

/** Build the Study Desk model: a school desk with a drawer and a crossbar, open notes, a stack of books, pencils and a globe. */
export function buildStudyDesk(g: THREE.Group) {
  const wood = mat(WOOD, 0.4);
  put(g, bevel(0.88, 0.04, 0.58, 0.016), wood, 0, 0.635, -0.02);
  put(g, bevel(0.8, 0.1, 0.5, 0.014), mat(0xc58f58, 0.45), 0, 0.57, -0.02);
  put(g, bevel(0.34, 0.075, 0.016, 0.006), wood, 0, 0.57, 0.236);
  put(g, sph(0.013, 10), mat(BRASS, 0.3), 0, 0.57, 0.25);
  for (const [sx, sz] of CORNERS)
    put(g, cyl(0.026, 0.017, 0.54, 12), wood, sx * 0.36, 0.27, -0.03 + sz * 0.2).rotation.set(sz * 0.06, 0, -sx * 0.06);
  put(g, capsule(0.012, 0.66), wood, 0, 0.18, -0.24).rotation.z = Math.PI / 2;
  for (const s of [-1, 1])
    put(g, bevel(0.15, 0.014, 0.21, 0.006), mat(0xfaf6ea, 0.8), -0.12 + s * 0.076, 0.665, 0.06).rotation.z = -s * 0.07;
  put(g, bevel(0.32, 0.008, 0.225, 0.003), mat(0x5f9440, 0.6), -0.12, 0.658, 0.06);
  for (let i = 0; i < 8; i++)
    put(
      g,
      bevel(0.1, 0.002, 0.007, 0.001),
      mat(0x8d99ae, 0.8),
      -0.196 + (i % 2) * 0.152,
      0.676,
      -0.01 + Math.floor(i / 2) * 0.034,
    );
  for (const [i, c] of [0xe76f51, 0x4d7ea8, 0xe9c46a].entries())
    put(g, bevel(0.2, 0.034, 0.15, 0.007), mat(c, 0.6), -0.28, 0.673 + i * 0.035, -0.19).rotation.y = (i - 1) * 0.14;
  put(g, cyl(0.034, 0.03, 0.085, 16), mat(TEAL, 0.3), 0.32, 0.7, 0.1);
  for (const [dx, c] of [
    [-0.012, 0xf2c14e],
    [0.004, 0xe5484d],
    [0.014, 0x3f7fb5],
  ] as const)
    put(g, capsule(0.0055, 0.12), mat(c, 0.5), 0.32 + dx, 0.765, 0.1).rotation.z = -dx * 14;
  put(g, cyl(0.045, 0.055, 0.02, 18), mat(BRASS, 0.3), 0.25, 0.665, -0.18);
  put(g, sph(0.085, 24), mat(0x4a9fc4, 0.3), 0.25, 0.79, -0.18);
  for (const [a, y, s] of [
    [0.4, 0.02, 1],
    [1.6, -0.02, 0.8],
    [2.9, 0.035, 0.7],
    [4.4, 0.0, 0.9],
  ] as const)
    put(g, sph(0.036 * s, 12), mat(0x7fb765, 0.6), 0.25 + Math.cos(a) * 0.06, 0.79 + y, -0.18 + Math.sin(a) * 0.06);
  put(g, torus(0.094, 0.006), mat(BRASS, 0.3), 0.25, 0.79, -0.18).rotation.y = 0.6;
  deskChair(g, 0, 0.82, 1, 0x5f9440);
}
