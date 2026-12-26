// The Water Cooler model.

import type * as THREE from 'three';

import { bevel, CHROME, cyl, mat, put, rbox, WHITE } from '../parts';
import { lathe } from './craft';

/** Build the Water Cooler model: a water cooler with a clear blue bottle that catches the light, ribbed, over a brushed cabinet. */
export function buildWaterCooler(g: THREE.Group) {
  put(g, rbox(0.42, 0.84, 0.4, 0.05), mat(0xf5f3ee, 0.3), 0, 0.43, -0.1);
  put(g, rbox(0.34, 0.24, 0.05, 0.02), mat(0x394049, 0.4), 0, 0.62, 0.09);
  put(g, bevel(0.3, 0.02, 0.13, 0.008), mat(CHROME, 0.25), 0, 0.5, 0.14);
  for (const [x, c] of [
    [-0.075, 0x3f97e0],
    [0.075, 0xe5484d],
  ] as const)
    put(g, bevel(0.05, 0.06, 0.07, 0.015), mat(c, 0.3), x, 0.67, 0.13);
  const water = mat(0x6cc0ee, 0.08, 0.22);
  put(
    g,
    lathe('cooler-bottle', [
      [0.05, 0],
      [0.055, 0.05],
      [0.17, 0.1],
      [0.175, 0.17],
      [0.162, 0.2],
      [0.175, 0.23],
      [0.175, 0.32],
      [0.162, 0.35],
      [0.175, 0.38],
      [0.17, 0.46],
      [0.1, 0.5],
      [0.0, 0.5],
    ]),
    water,
    0,
    0.84,
    -0.1,
  );
  put(g, cyl(0.04, 0.034, 0.3, 14), mat(WHITE, 0.4), 0.26, 0.62, -0.06);
}
