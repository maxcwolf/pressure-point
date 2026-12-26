// The Stretch Rack model.

import type * as THREE from 'three';

import { bevel, capsule, CHROME, cyl, DARK, mat, put, sph, torus, WOOD } from '../parts';

/** Build the Stretch Rack model: a timber and steel rack with rolled mats, kettlebells, a ball and bands on hooks. */
export function buildStretchRack(g: THREE.Group) {
  const steel = mat(0x2f3640, 0.45);
  const shelf = mat(WOOD, 0.45);
  for (const s of [-1, 1])
    for (const z of [-0.28, 0.08]) {
      put(g, bevel(0.045, 1.24, 0.045, 0.014), steel, s * 0.37, 0.62, z);
      put(g, cyl(0.03, 0.035, 0.02, 12), mat(DARK, 0.7), s * 0.37, 0.01, z);
    }
  for (const s of [-1, 1])
    for (const y of [0.2, 1.2]) put(g, bevel(0.035, 0.035, 0.36, 0.01), steel, s * 0.37, y, -0.1);
  for (const y of [0.2, 0.58, 0.96]) {
    for (const z of [-0.23, -0.1, 0.03]) put(g, bevel(0.7, 0.025, 0.115, 0.01), shelf, 0, y, z);
    put(g, capsule(0.009, 0.68), mat(CHROME, 0.3), 0, y + 0.06, 0.095).rotation.z = Math.PI / 2;
  }
  // mats rolled up, their spiral ends out to the side, and straps round them
  for (const [y, z, c, r] of [
    [0.68, -0.2, 0xe76f51, 0.085],
    [0.68, -0.01, 0xe9c46a, 0.085],
    [1.06, -0.11, 0x4a9fe0, 0.09],
  ] as const) {
    put(g, cyl(r, r, 0.6, 22), mat(c, 0.92), 0, y, z).rotation.z = Math.PI / 2;
    for (const s of [-1, 1])
      for (const k of [0.92, 0.58, 0.24])
        put(g, torus(r * k, r * 0.12), mat(c, 0.92), s * 0.3, y, z).rotation.y = Math.PI / 2;
    for (const x of [-0.16, 0.16])
      put(g, torus(r + 0.004, 0.007), mat(0x2b3038, 0.7), x, y, z).rotation.y = Math.PI / 2;
  }
  for (const [x, c, s] of [
    [-0.24, 0x8a6fd1, 1],
    [-0.04, 0x2fa8a0, 0.86],
    [0.13, 0xe76f51, 0.74],
  ] as const) {
    put(g, sph(0.085 * s, 18), mat(c, 0.4), x, 0.215 + 0.082 * s, -0.08);
    put(g, torus(0.05 * s, 0.015 * s), mat(0x2b3038, 0.45), x, 0.22 + 0.185 * s, -0.08);
  }
  put(g, sph(0.095, 20), mat(0xf2b7a0, 0.55), 0.27, 0.31, -0.08);
  for (const [y, c, z] of [
    [0.85, 0xe5484d, 0.0],
    [0.72, 0x3bb273, 0.09],
    [0.86, 0xf2c14e, -0.13],
  ] as const) {
    put(g, capsule(0.01, 0.03), mat(CHROME, 0.3), 0.405, y + 0.1, z).rotation.z = Math.PI / 2;
    put(g, torus(0.08, 0.014), mat(c, 0.6), 0.42, y + 0.012, z).rotation.y = Math.PI / 2;
  }
}
