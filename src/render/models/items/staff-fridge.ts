// The Staff Fridge model.

import type * as THREE from 'three';

import { bevel, capsule, CHROME, cyl, mat, put, rbox } from '../parts';
import { CORNERS } from './craft';

/** Build the Staff Fridge model: a round-shouldered enamel fridge with chrome trim, notes and a drawing under magnets. */
export function buildStaffFridge(g: THREE.Group) {
  const enamel = mat(0xf0e9d8, 0.22);
  const chrome = mat(CHROME, 0.2);
  for (const [sx, sz] of CORNERS) put(g, cyl(0.03, 0.03, 0.06, 12), chrome, sx * 0.28, 0.03, -0.1 + sz * 0.24);
  put(g, rbox(0.74, 1.62, 0.6, 0.11), enamel, 0, 0.87, -0.13);
  put(g, rbox(0.71, 0.4, 0.1, 0.05), enamel, 0, 1.44, 0.2);
  put(g, rbox(0.71, 1.1, 0.1, 0.05), enamel, 0, 0.67, 0.2);
  put(g, bevel(0.72, 0.014, 0.11, 0.006), chrome, 0, 1.232, 0.2);
  for (const [y, h] of [
    [1.38, 0.16],
    [1.02, 0.24],
  ] as const) {
    put(g, capsule(0.017, h), chrome, 0.27, y, 0.295);
    for (const s of [-1, 1])
      put(g, cyl(0.012, 0.012, 0.045, 10), chrome, 0.27, y + (s * h) / 2.3, 0.27).rotation.x = Math.PI / 2;
  }
  put(g, bevel(0.17, 0.04, 0.014, 0.006), chrome, -0.2, 1.55, 0.254);
  for (const [x, y, c, turn] of [
    [-0.18, 1.06, 0xf2e15e, 0.1],
    [0.02, 0.97, 0xf7a8c4, -0.15],
    [-0.12, 0.76, 0x9fe0b4, -0.05],
    [0.09, 0.62, 0xf2e15e, 0.2],
    [-0.08, 1.37, 0x9ccbf2, 0.12],
  ] as const) {
    put(g, bevel(0.14, 0.14, 0.006, 0.002), mat(c, 0.9), x, y, 0.254).rotation.z = turn;
    for (let i = 0; i < 2; i++)
      put(g, bevel(0.08, 0.007, 0.003, 0.001), mat(0x6b7280, 0.9), x, y + 0.02 - i * 0.03, 0.258).rotation.z = turn;
    put(g, cyl(0.014, 0.014, 0.014, 12), mat(0xe5484d, 0.3), x, y + 0.055, 0.262).rotation.x = Math.PI / 2;
  }
  put(g, rbox(0.4, 0.15, 0.26, 0.03), mat(0xc99c62, 0.9), -0.06, 1.75, -0.14);
  put(g, bevel(0.41, 0.03, 0.27, 0.01), mat(0xb0803f, 0.9), -0.06, 1.8, -0.14);
}
