// The Reiki Altar model.

import type * as THREE from 'three';

import { bevel, capsule, CREAM, cyl, mat, put, rbox, sph, torus, WOOD, WOOD_DARK } from '../parts';
import { BRASS, CORNERS, TEAL } from './craft';
import { idle } from './idle';

/** Build the Reiki Altar model: a cabinet with carved doors under a runner, candles in holders, a crystal and flowers. */
export function buildReikiAltar(g: THREE.Group) {
  const wood = mat(WOOD_DARK, 0.4);
  for (const [sx, sz] of CORNERS) put(g, cyl(0.03, 0.022, 0.1, 12), wood, sx * 0.36, 0.05, -0.16 + sz * 0.18);
  put(g, rbox(0.84, 0.52, 0.46, 0.025), wood, 0, 0.35, -0.16);
  for (const s of [-1, 1]) {
    put(g, bevel(0.37, 0.42, 0.02, 0.01), mat(0x7d4f30, 0.4), s * 0.2, 0.35, 0.072);
    put(g, torus(0.1, 0.012), mat(BRASS, 0.3), s * 0.2, 0.36, 0.084);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      put(
        g,
        sph(0.026, 10),
        mat(BRASS, 0.3),
        s * 0.2 + Math.cos(a) * 0.055,
        0.36 + Math.sin(a) * 0.055,
        0.082,
      ).scale.z = 0.3;
    }
    put(g, sph(0.014, 10), mat(BRASS, 0.3), s * 0.035, 0.35, 0.088);
  }
  put(g, bevel(0.92, 0.035, 0.52, 0.015), mat(WOOD, 0.4), 0, 0.63, -0.16);
  put(g, bevel(0.4, 0.012, 0.535, 0.005), mat(0x7a5aa8, 0.9), 0, 0.652, -0.155);
  put(g, bevel(0.4, 0.14, 0.012, 0.005), mat(0x7a5aa8, 0.9), 0, 0.585, 0.112);
  for (let i = 0; i < 8; i++) put(g, capsule(0.008, 0.03), mat(0xe6b866, 0.8), -0.175 + i * 0.05, 0.505, 0.112);
  for (const [x, h] of [
    [-0.34, 0.2],
    [-0.23, 0.13],
  ] as const) {
    put(g, cyl(0.055, 0.035, 0.03, 18), mat(BRASS, 0.28), x, 0.665, -0.1);
    put(g, cyl(0.034, 0.036, h, 18), mat(CREAM, 0.5), x, 0.68 + h / 2, -0.1);
    put(
      g,
      sph(0.02, 12),
      idle(mat(0xffb347, 0.4, 1.6), { kind: 'flicker', by: 0.45, from: 0.8 }),
      x,
      0.705 + h,
      -0.1,
    ).scale.y = 1.8;
  }
  put(g, cyl(0.06, 0.075, 0.03, 8), wood, 0.03, 0.672, -0.14);
  for (const [dx, dz, h, lean] of [
    [0, 0, 0.24, 0],
    [0.04, 0.02, 0.14, -0.35],
    [-0.04, 0.02, 0.16, 0.3],
    [0.01, -0.03, 0.13, 0.1],
  ] as const) {
    const point = put(g, cyl(0.001, 0.036, h, 6), mat(0xd9c8f5, 0.12, 0.35), 0.03 + dx, 0.685 + h / 2, -0.14 + dz);
    point.rotation.z = lean;
  }
  put(g, bevel(0.21, 0.27, 0.025, 0.01), mat(BRASS, 0.3), 0.28, 0.79, -0.3).rotation.x = -0.12;
  put(g, bevel(0.15, 0.2, 0.012, 0.004), mat(0x9cc2d6, 0.4), 0.28, 0.79, -0.286).rotation.x = -0.12;
  put(g, sph(0.03, 12), mat(0xf2d6b8, 0.6), 0.28, 0.81, -0.28).scale.z = 0.3;
  put(g, cyl(0.028, 0.036, 0.09, 14), mat(TEAL, 0.25), 0.37, 0.69, -0.02);
  for (const [dx, dz, c] of [
    [0, 0, 0xf6a6bb],
    [0.03, 0.02, 0xfff1d0],
    [-0.03, 0.015, 0xf6a6bb],
  ] as const)
    put(g, sph(0.027, 10), mat(c, 0.7), 0.37 + dx, 0.765, -0.02 + dz);
}
